import * as THREE from 'three';
import { merge, part, PAT, roughen, type PartOpts } from '../engine/util';
import type { Look } from './gear';
import { B, BONE, C, dark, gem, H, LE, lit, M, oct, P, ringY, type G } from './gearkit';
import { blade, box, cone, cyl, sheet, sph, tor } from './heroform';

/**
 * Weapons of the rogue and the archer. Blades are built like a sword, with the grip at the origin and
 * the point along +Y. A bow has its grip at the origin, limbs along Y and arrows flying along +Z.
 */
const S: PartOpts = { metal: 0.85 };
/** Half the length of a bow. The string runs between these two points. */
export const BOW_TIP = 0.62;
const TIP_Z = -0.12;
type P2 = [number, number];
type P3 = [number, number, number];

/** Outline drawn on the left and right of a curved middle line. */
function curved(mid: P2[], w: number[], d: number, col: string, o: PartOpts) {
  const side = (s: number) => mid.map(([x, y], i) => new THREE.Vector2(x + s * w[i], y)),
    a = new THREE.SplineCurve(side(-1)).getPoints(14),
    b = new THREE.SplineCurve(side(1)).getPoints(14).reverse();
  return part(sheet(new THREE.Shape([...a, ...b]), d, 0.006).translate(0, 0, -d / 2), col, o);
}
/** A rod that follows a line and thins out towards both ends. */
function rod(p: P3[], r: number, thin: number, col: string, o: PartOpts, flat = 1) {
  const n = 20,
    m = 7,
    c = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))),
    g = new THREE.TubeGeometry(c, n, r, m),
    a = g.attributes.position,
    mid = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      k = thin + (1 - thin) * Math.sin(t * Math.PI) ** 0.7;
    c.getPointAt(t, mid);
    for (let j = 0; j <= m; j++) {
      const q = i * (m + 1) + j;
      a.setXYZ(q, mid.x + (a.getX(q) - mid.x) * k * flat, mid.y + (a.getY(q) - mid.y) * k, mid.z + (a.getZ(q) - mid.z) * k);
    }
  }
  g.computeVertexNormals();
  return part(g, col, o);
}
export const feather = (len: number, w: number, col: string, o: PartOpts = { pat: PAT.FEATHER }) =>
  part(
    cone(w, len, 6)
      .scale(1, 1, 0.22)
      .translate(0, len / 2, 0),
    col,
    o,
  );

// ------------------------------------------------------------------ pairs of blades
export function dagger(L: Look): G {
  const g: G[] = [],
    v = L.v,
    grip = (col: string, len = 0.17, o = H) =>
      g.push(part(cyl(0.021, 0.024, len, 8).translate(0, -0.02, 0), col, o), gem(sph(0.03, 8, 6).translate(0, -0.12, 0), L)),
    guard = (w: number, bend = 0) => {
      for (const s of [-1, 1])
        g.push(
          part(
            cone(0.022, w, 6)
              .rotateZ(-s * (1.571 - bend))
              .translate((s * w) / 2, 0.075 + bend * w * 0.4, 0),
            L.trim,
            M,
          ),
        );
      g.push(part(sph(0.032, 8, 6).translate(0, 0.075, 0), L.trim, M));
    },
    core = (len: number, w = 0.02) => g.push(part(box(w, len, 0.03).translate(0, 0.12 + len / 2, 0), L.glow, { pat: PAT.BLADE }));
  if (v < 0) {
    // nothing equipped: a wooden fork from somebody's kitchen
    g.push(
      part(cyl(0.015, 0.02, 0.36, 7).translate(0, 0.06, 0), '#a8794c', P),
      part(box(0.085, 0.05, 0.022).translate(0, 0.26, 0), '#a8794c', P),
    );
    for (const x of [-0.032, 0, 0.032]) g.push(part(cone(0.011, 0.13, 5).translate(x, 0.34, 0), '#b88a5a', P));
  } else if (L.uniq === 'eye') {
    grip('#1c1430');
    guard(0.13, 0.9);
    g.push(
      blade(
        [
          [0.05, 0],
          [0.036, 0.1],
          [0.055, 0.24],
          [0, 0.52],
        ],
        '#2a1e40',
        { pat: PAT.VOID },
        0.032,
      ),
      part(sph(0.05, 12, 9).translate(0, 0.13, 0.012), '#f0e0f0'),
      part(sph(0.03, 10, 7).translate(0, 0.13, 0.046), '#ff2a6a', { emis: 2 }),
    );
  } else if (L.uniq === 'volcano') {
    grip('#2a1c1a');
    guard(0.12);
    g.push(
      part(
        roughen(cone(0.075, 0.5, 5), 0.25, 9, 3)
          .scale(1, 1, 0.55)
          .translate(0, 0.33, 0),
        '#3a2622',
        { pat: PAT.MAGMA },
      ),
      part(cone(0.03, 0.34, 5).scale(1, 1, 1.25).translate(0, 0.28, 0), '#ff5a1a', { emis: 1.5 }),
    );
  } else if (L.uniq === 'fire') {
    grip('#3a1410');
    guard(0.14, -0.5);
    const w = (k: number): P2[] =>
      Array.from({ length: 11 }, (_, i) => [(0.055 + Math.sin(i * 1.9) * 0.014) * (1 - (i / 10) ** 2) * k, i * 0.052 * (0.92 + k * 0.08)]);
    g.push(blade(w(1), '#4a1a12', S), blade(w(0.5), '#ff7a1a', { emis: 1.6 }, 0.034));
  } else if (L.uniq === 'venom') {
    grip('#2a3a22');
    guard(0.12, 0.8);
    g.push(
      curved(
        [
          [0, 0.08],
          [0.035, 0.26],
          [0.01, 0.44],
          [-0.06, 0.6],
        ],
        [0.036, 0.038, 0.026, 0.002],
        0.026,
        '#dfe8c8',
        B,
      ),
      curved(
        [
          [0.004, 0.12],
          [0.036, 0.27],
          [0.013, 0.42],
          [-0.035, 0.53],
        ],
        [0.01, 0.012, 0.009, 0.002],
        0.036,
        '#8fff4a',
        { emis: 1.7 },
      ),
      part(roughen(tor(0.03, 0.014, 14).rotateX(1.571), 0.2, 9, 2).translate(0, -0.02, 0), '#4a7a4a', { pat: PAT.SCALE }),
      part(sph(0.018, 7, 5).translate(-0.055, 0.63, 0), '#8fff4a', { emis: 1.6 }),
    );
  } else if (L.uniq === 'twins') {
    grip('#5a1a30');
    guard(0.13, 0.5);
    g.push(
      blade(
        [
          [0.03, 0],
          [0.042, 0.1],
          [0.03, 0.34],
          [0, 0.56],
        ],
        '#eef2fb',
        S,
        0.02,
      ),
      part(oct(0.03).translate(0, 0.075, 0.03), L.glow, { emis: 1.7 }),
    );
    for (const s of [-1, 1])
      g.push(
        part(
          cone(0.016, 0.15, 5)
            .rotateZ(-s * 0.35)
            .translate(s * 0.075, 0.18, 0),
          L.trim,
          M,
        ),
      );
    core(0.34, 0.014);
  } else if (v === 0) {
    g.push(
      part(cyl(0.016, 0.02, 0.19, 8).translate(0, -0.02, 0), '#c8bca4', B),
      curved(
        [
          [0, 0.07],
          [0.006, 0.2],
          [0.008, 0.31],
          [0.002, 0.37],
        ],
        [0.013, 0.027, 0.032, 0.01],
        0.012,
        '#a8adb0',
        { metal: 0.6 },
      ),
    );
    if (L.rar) core(0.16, 0.012);
  } else if (v === 1) {
    g.push(
      part(box(0.044, 0.2, 0.034).translate(0, -0.02, 0), '#7a4a2a', P),
      part(box(0.05, 0.03, 0.04).translate(0, 0.075, 0), L.trim, M),
      curved(
        [
          [0, 0.08],
          [0.004, 0.2],
          [0.008, 0.31],
          [0.024, 0.39],
        ],
        [0.028, 0.03, 0.024, 0.001],
        0.015,
        '#aab2bc',
        S,
      ),
    );
    for (const y of [-0.07, 0.02]) g.push(part(sph(0.009, 6, 4).translate(0, y, 0.018), L.trim, M));
    if (L.rar) core(0.18, 0.012);
  } else if (v === 2) {
    grip('#2c2a34');
    guard(0.09);
    g.push(
      blade(
        [
          [0.036, 0],
          [0.034, 0.26],
          [0, 0.42],
        ],
        '#b4bcc8',
        S,
        0.02,
      ),
    );
    if (L.rar) core(0.26, 0.014);
  } else if (v === 3) {
    // the guild's own: a wavy blade with a finger ring
    grip('#2a1830');
    guard(0.11, 0.7);
    g.push(
      blade(
        Array.from({ length: 13 }, (_, i) => [(0.036 + Math.sin(i * 1.55) * 0.009) * (1 - (i / 12) ** 3), i * 0.04] as P2),
        '#d0d2e0',
        S,
        0.02,
      ),
      part(tor(0.034, 0.009, 14).translate(0, -0.155, 0), L.trim, M),
    );
    core(0.34, 0.013);
  } else if (v === 4) {
    // a raven's beak on a feathered grip
    grip('#20242e');
    g.push(
      curved(
        [
          [0, 0.05],
          [0.03, 0.2],
          [0.02, 0.36],
          [-0.06, 0.52],
        ],
        [0.05, 0.048, 0.034, 0.002],
        0.034,
        '#262c3a',
        { metal: 0.7 },
      ),
      curved(
        [
          [0.034, 0.08],
          [0.066, 0.21],
          [0.046, 0.37],
          [-0.05, 0.525],
        ],
        [0.008, 0.009, 0.008, 0.002],
        0.02,
        '#c8d4ea',
        S,
      ),
      part(sph(0.016, 8, 6).translate(0.006, 0.12, 0.024), L.ember ?? L.glow, { emis: 1.6 }),
    );
    for (let i = 0; i < 4; i++)
      g.push(
        feather(0.15, 0.022, i % 2 ? '#1c2030' : '#323c54')
          .rotateZ(2.5 + i * 0.42)
          .translate(0, 0.07, 0.01 - i * 0.006),
      );
    core(0.24, 0.01);
  } else if (v === 5) {
    // a snake's fang, still wet
    grip('#243a24');
    g.push(
      part(roughen(sph(0.048, 10, 8).scale(1, 0.8, 0.9), 0.15, 9, 2).translate(0, 0.075, 0), '#3a6a44', { pat: PAT.SCALE }),
      curved(
        [
          [0, 0.09],
          [0.03, 0.24],
          [0.016, 0.4],
          [-0.045, 0.55],
        ],
        [0.032, 0.03, 0.021, 0.002],
        0.028,
        '#ece4c4',
        B,
      ),
      lit(
        curved(
          [
            [0.0, 0.13],
            [0.03, 0.25],
            [0.017, 0.38],
            [-0.025, 0.48],
          ],
          [0.007, 0.008, 0.007, 0.002],
          0.036,
          '#fff',
          {},
        ),
        L,
        1.4,
      ),
      gem(sph(0.014, 7, 5).translate(0.03, 0.09, 0.036), { ...L, rar: Math.max(1, L.rar) }),
    );
    core(0.18, 0.008);
  } else {
    // a splinter of the moon
    grip('#1c1634');
    g.push(
      curved(
        [
          [0, 0.06],
          [0.075, 0.22],
          [0.06, 0.42],
          [-0.05, 0.6],
        ],
        [0.03, 0.042, 0.032, 0.001],
        0.02,
        '#dfe2ff',
        S,
      ),
      curved(
        [
          [0, -0.04],
          [0.045, -0.13],
          [0.03, -0.22],
          [-0.03, -0.28],
        ],
        [0.014, 0.02, 0.014, 0.001],
        0.016,
        '#dfe2ff',
        S,
      ),
      lit(
        curved(
          [
            [0.03, 0.09],
            [0.115, 0.23],
            [0.095, 0.43],
            [-0.035, 0.602],
          ],
          [0.005, 0.007, 0.006, 0.001],
          0.026,
          '#fff',
          {},
        ),
        L,
        2,
      ),
      lit(oct(0.026, 1.5).translate(-0.04, 0.2, 0), L, 1.8),
      lit(oct(0.018, 1.5).translate(-0.05, 0.31, 0), L, 1.8),
    );
    core(0.3, 0.01);
  }
  return merge(g);
}
export function claw(L: Look): G {
  const g: G[] = [],
    v = L.v,
    /** Three or four blades from the knuckles. */
    set = (n: number, len: number, w: number, bend: number, col: string, o: PartOpts, edge?: string) => {
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.042,
          l = len * (1 - Math.abs(i - (n - 1) / 2) * 0.09);
        g.push(
          curved(
            [
              [0, 0],
              [bend * 0.4, l * 0.4],
              [bend * 0.3, l * 0.75],
              [-bend, l],
            ],
            [w, w, w * 0.7, 0.001],
            0.013,
            col,
            o,
          )
            .rotateY(1.571)
            .translate(x, 0.07, 0.02),
        );
        if (edge) g.push(part(box(0.006, l * 0.6, 0.01).translate(x, 0.08 + l * 0.32, 0.02 - bend * 0.35 + w), edge, { emis: 1.5 }));
      }
    };
  g.push(
    part(cyl(0.017, 0.017, 0.12, 8).rotateZ(1.571), LE, H),
    part(box(0.17, 0.05, 0.05).translate(0, 0.055, 0.02), v < 2 ? '#6a5a4c' : L.metal, v ? M : P),
  );
  for (const s of [-1, 1]) g.push(part(box(0.016, 0.09, 0.03).translate(s * 0.07, 0.03, 0.01), v < 2 ? '#6a5a4c' : L.trim, v ? M : P));
  if (v <= 0) set(3, 0.24, 0.011, 0.05, '#8a7464', { metal: 0.5, pat: PAT.HIDE });
  else if (v === 1) set(2, 0.3, 0.013, 0.08, '#9aa2ac', S);
  else if (v === 2) set(3, 0.34, 0.013, 0.03, '#aab4c4', S);
  else if (v === 3) set(3, 0.4, 0.016, 0.05, '#ccd0de', S, L.glow);
  else if (v === 4) {
    set(4, 0.36, 0.015, 0.1, '#2a3040', { metal: 0.7 }, L.rar > 1 ? L.glow : undefined);
    for (let i = 0; i < 5; i++)
      g.push(
        feather(0.15, 0.022, i % 2 ? '#1c2030' : '#323c54')
          .rotateZ(Math.PI + (i - 2) * 0.3)
          .translate((i - 2) * 0.028, 0.05, 0.055),
      );
  } else if (v === 5) {
    set(3, 0.4, 0.019, 0.12, '#ece4c4', B, L.ember ?? '#a8ff4a');
    g.push(part(roughen(box(0.18, 0.06, 0.06), 0.12, 9, 3).translate(0, 0.05, 0.025), '#3a6a44', { pat: PAT.SCALE }));
  } else {
    set(3, 0.46, 0.018, 0.1, '#e4e6ff', S, L.ember ?? '#b8a0ff');
    g.push(
      lit(oct(0.035).translate(0, 0.06, 0.055), L, 1.9),
      part(new THREE.TorusGeometry(0.1, 0.012, 6, 18, 3.4).rotateZ(-0.13).translate(0, 0.02, 0.05), L.metal, M),
    );
  }
  if (v > 0) g.push(gem(sph(0.02, 8, 6).translate(0, 0.055, 0.05), L));
  return merge(g);
}

// ------------------------------------------------------------------ bows
export function bow(L: Look): G {
  const g: G[] = [],
    /** The fire bow is the flame bird's, burning. */
    v = L.uniq === 'fire' ? 5 : L.v,
    T = BOW_TIP,
    /** Both limbs in one bend. `out` is how far the belly stands from the string, `hook` curls the ends forward. */
    limbs = (r: number, col: string, o: PartOpts, out = 0.02, hook = 0, flat = 1) => {
      const half: P3[] = [
        [0, 0.16, out + 0.015],
        [0, 0.36, out - 0.02],
        [0, 0.52, TIP_Z + 0.035],
        [0, T, TIP_Z],
        ...(hook ? ([[0, T + hook * 0.7, TIP_Z + hook]] as P3[]) : []),
      ];
      g.push(rod([...half.map(([x, y, z]) => [x, -y, z] as P3).reverse(), [0, 0, 0], ...half], r, 0.34, col, o, flat));
    },
    grip = (col: string, len = 0.16) => g.push(part(cyl(0.028, 0.028, len, 10), col, H)),
    ends = (col: string, o = M) => {
      for (const s of [-1, 1]) g.push(part(cyl(0.017, 0.017, 0.05, 8).translate(0, s * T, TIP_Z), col, o));
    },
    both = (f: (s: number) => G | G[]) => {
      for (const s of [-1, 1]) g.push(...[f(s)].flat());
    };
  if (v < 0) limbs(0.013, '#8a6a42', { pat: PAT.BARK });
  else if (L.uniq === 'volcano') {
    limbs(0.036, '#3a2622', { pat: PAT.MAGMA }, 0.03);
    grip('#1c1210');
    both((s) =>
      [0, 1, 2].map((i) =>
        part(
          roughen(cone(0.035, 0.16 - i * 0.03, 5), 0.3, 9, i)
            .rotateX(s * 0.9)
            .translate(0, s * (0.2 + i * 0.13), 0.06 - i * 0.03),
          i % 2 ? '#ff5a1a' : '#3a2622',
          i % 2 ? { emis: 1.4 } : { pat: PAT.MAGMA },
        ),
      ),
    );
  } else if (L.uniq === 'eye') {
    limbs(0.027, '#2a1e40', { pat: PAT.VOID }, 0.03, 0.06);
    both((s) =>
      [0, 1, 2].map((i) =>
        part(
          cone(0.02, 0.13, 5)
            .rotateX(s * 1.1)
            .translate(0, s * (0.16 + i * 0.13), 0.07 - i * 0.03),
          '#8a3ac8',
          M,
        ),
      ),
    );
    g.push(
      part(sph(0.062, 14, 10).translate(0, 0, 0.03), '#f0e0f0'),
      part(sph(0.037, 10, 7).translate(0, 0, 0.071), '#ff2a6a', { emis: 2 }),
    );
  } else if (L.uniq === 'rain') {
    limbs(0.024, '#26305e', { metal: 0.6 }, 0.03, 0.07);
    grip('#f0e4a0');
    ends(L.trim);
    both((s) =>
      [0, 1, 2, 3].map((i) =>
        part(
          oct(0.03 - i * 0.004, 1.3).translate(i % 2 ? 0.03 : -0.03, s * (0.14 + i * 0.12), 0.05 - i * 0.03),
          i % 2 ? '#fff8d0' : L.glow,
          { emis: 1.8 },
        ),
      ),
    );
    g.push(part(new THREE.TorusGeometry(0.13, 0.009, 6, 24, 3.6).rotateY(1.571).rotateX(-1.8).translate(0, 0, 0.0), L.trim, M));
  } else if (L.uniq === 'hawk') {
    limbs(0.022, '#8a5a34', P, 0.03, 0.05);
    grip('#f0e8d8');
    both((s) =>
      [0, 1, 2, 3, 4].map((i) =>
        feather(0.25 - i * 0.02, 0.034, i % 2 ? '#f4ece0' : '#a8744a')
          .rotateX(s > 0 ? 0.75 : 2.4)
          .translate(0, s * (0.12 + i * 0.075), 0.03 - i * 0.012),
      ),
    );
    g.push(
      part(sph(0.045, 10, 8).translate(0, 0.0, 0.035), '#f4ece0', H),
      part(cone(0.02, 0.07, 5).rotateX(1.9).translate(0, -0.01, 0.09), '#ffb83a', M),
      part(sph(0.012, 6, 5).translate(0.03, 0.018, 0.062), L.glow, { emis: 1.8 }),
      part(sph(0.012, 6, 5).translate(-0.03, 0.018, 0.062), L.glow, { emis: 1.8 }),
    );
  } else if (v === 0) {
    limbs(0.017, '#7a5836', { pat: PAT.BARK });
    g.push(
      part(cyl(0.006, 0.01, 0.12, 5).rotateX(0.9).translate(0, 0.3, 0.04), '#7a5836', P),
      part(sph(0.04, 8, 5).scale(0.7, 0.25, 1).rotateX(-0.5).translate(0, 0.34, 0.1), '#7aae3a', C),
      part(ringY(0.024, 0.008, 0.04), '#c8b48c', C),
      part(ringY(0.024, 0.008, -0.04), '#c8b48c', C),
    );
  } else if (v === 1) {
    limbs(0.02, '#8a5c34', P);
    grip(LE);
    ends(BONE, B);
  } else if (v === 2) {
    limbs(0.023, '#6a4426', P, 0.02, 0.05);
    grip('#2c4a30');
    ends(L.trim);
    both((s) => [
      part(cyl(0.025, 0.025, 0.05, 10).translate(0, s * 0.24, 0.012), L.trim, M),
      part(
        sph(0.035, 8, 5)
          .scale(0.7, 1.3, 0.3)
          .translate(0, s * 0.13, 0.045),
        '#4a8a3a',
        C,
      ),
    ]);
  } else if (v === 3) {
    limbs(0.023, '#5a2e1c', P, 0.03, 0.07);
    grip('#e8dcc4');
    ends(L.trim);
    both((s) => [
      part(cyl(0.027, 0.024, 0.07, 10).translate(0, s * 0.12, 0.025), L.trim, M),
      part(cyl(0.02, 0.02, 0.03, 10).translate(0, s * 0.42, -0.03), L.trim, M),
      feather(0.17, 0.026, '#e8d8c0')
        .rotateX(s > 0 ? 0.6 : 2.54)
        .translate(0.012, s * 0.15, 0.03),
      feather(0.14, 0.024, '#9a6438')
        .rotateX(s > 0 ? 0.95 : 2.2)
        .translate(-0.012, s * 0.15, 0.03),
    ]);
  } else if (v === 4) {
    // made from the antlers it is named after
    limbs(0.026, '#d8c8a4', B, 0.03, 0.09);
    grip('#5a4028', 0.18);
    both((s) =>
      [0, 1, 2].map((i) =>
        part(
          cone(0.021 - i * 0.003, 0.21 - i * 0.04, 6)
            .translate(0, 0.09, 0)
            .rotateX(s > 0 ? 0.85 - i * 0.1 : 2.3 + i * 0.1)
            .translate(0, s * (0.17 + i * 0.13), 0.035 - i * 0.025),
          '#e8dcbc',
          B,
        ),
      ),
    );
  } else if (v === 5) {
    limbs(0.024, '#3a1816', { metal: 0.5 }, 0.03, 0.06);
    grip('#1c0e0c');
    both((s) =>
      [0, 1, 2, 3, 4].map((i) => {
        const q = cone(0.028, 0.25 - i * 0.03, 6)
          .scale(0.35, 1, 1)
          .translate(0, 0.1, 0)
          .rotateX(s > 0 ? 0.7 - i * 0.08 : 2.44 + i * 0.08)
          .translate(0, s * (0.1 + i * 0.09), 0.03 - i * 0.018);
        return i % 2 ? lit(q, L, 1.3) : part(q, '#c83a18', { emis: 0.35, pat: PAT.FEATHER });
      }),
    );
  } else {
    // two limbs with light held between them
    limbs(0.017, '#d8f4ee', M, 0.05, 0.08);
    limbs(0.013, '#6fc0b8', M, -0.03, 0);
    grip('#123a44');
    ends(L.trim);
    both((s) => [0, 1, 2, 3].map((i) => lit(oct(0.027 - i * 0.004, 1.9).translate(0, s * (0.12 + i * 0.1), 0.012 - i * 0.022), L, 1.8)));
    g.push(lit(tor(0.075, 0.008, 22).rotateY(1.571), L, 1.7));
  }
  if (v >= 0 && !L.uniq) g.push(gem(oct(0.026).translate(0, 0, 0.032), L));
  if (v >= 0 && L.rar > 1)
    both((s) =>
      part(
        box(0.008, 0.16, 0.012)
          .rotateX(s * -0.12)
          .translate(0, s * 0.28, 0.022),
        L.glow,
        { pat: PAT.BLADE },
      ),
    );
  return merge(g);
}
export function crossbow(L: Look): G {
  const g: G[] = [],
    v = L.v,
    wood = ['#7a5836', '#8a5c34', '#5a4030', '#5a2e1c', '#4a3624', '#2e1614', '#183c46'][Math.max(0, v)],
    steel = ['#8a7464', '#8f98a2', '#79838f', '#c0a878', '#e0d4b0', '#6a2418', '#cfeee8'][Math.max(0, v)];
  if (v <= 0) {
    // a slingshot
    g.push(part(roughen(cyl(0.022, 0.026, 0.26, 8), 0.2, 8, 2).translate(0, 0, 0), wood, { pat: PAT.BARK }));
    for (const s of [-1, 1])
      g.push(
        part(
          cyl(0.016, 0.021, 0.21, 8)
            .rotateZ(-s * 0.5)
            .translate(s * 0.05, 0.2, 0),
          wood,
          { pat: PAT.BARK },
        ),
        part(
          box(0.012, 0.22, 0.02)
            .rotateZ(s * 0.42)
            .rotateX(0.0)
            .translate(s * 0.052, 0.2, 0.03),
          '#b8483a',
          C,
        ),
      );
    g.push(part(box(0.05, 0.035, 0.012).translate(0, 0.1, 0.034), LE, H), gem(sph(0.02, 8, 6).translate(0, 0.1, 0.05), L));
    return merge(g);
  }
  const W = 0.27 + v * 0.018,
    Y = 0.46;
  g.push(
    // stock with a groove, trigger grip and butt
    part(box(0.052, 0.62, 0.06).translate(0, 0.2, 0.03), wood, P),
    part(box(0.05, 0.2, 0.085).rotateX(0.18).translate(0, -0.18, 0.012), wood, P),
    part(cyl(0.02, 0.023, 0.13, 8).rotateX(1.25).translate(0, -0.01, -0.03), LE, H),
    part(box(0.014, 0.52, 0.012).translate(0, 0.22, 0.062), '#14181e'),
    part(box(0.06, 0.05, 0.075).translate(0, 0.08, 0.03), steel, M),
    part(
      tor(0.045, 0.009, 14)
        .scale(0.8, 1, 1)
        .rotateY(1.571)
        .translate(0, Y + 0.09, 0.03),
      steel,
      M,
    ),
    part(box(0.07, 0.06, 0.08).translate(0, Y - 0.02, 0.03), L.trim, M),
    rod(
      [
        [-W, Y - 0.13, 0.04],
        [-W * 0.6, Y - 0.03, 0.04],
        [0, Y + 0.02, 0.04],
        [W * 0.6, Y - 0.03, 0.04],
        [W, Y - 0.13, 0.04],
      ],
      0.026,
      0.45,
      steel,
      v === 4 ? B : M,
    ),
    gem(oct(0.024).translate(0, 0.3, 0.07), L),
  );
  // its own fixed string, drawn back to the catch
  for (const s of [-1, 1]) {
    const a = new THREE.Vector2(s * W, Y - 0.13),
      b = new THREE.Vector2(0, 0.12),
      d = a.clone().sub(b);
    g.push(
      part(
        cyl(0.005, 0.005, d.length(), 5)
          .rotateZ(-Math.atan2(d.x, d.y))
          .translate((a.x + b.x) / 2, (a.y + b.y) / 2, 0.066),
        '#e8e0cc',
      ),
    );
  }
  if (v === 3)
    for (const s of [-1, 1])
      g.push(
        feather(0.18, 0.028, '#e8d8c0')
          .rotateZ(-s * 2.1)
          .translate(s * 0.03, Y, 0.075),
        feather(0.14, 0.024, '#9a6438')
          .rotateZ(-s * 1.8)
          .translate(s * 0.03, Y + 0.02, 0.08),
      );
  if (v === 4)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        g.push(
          part(
            cone(0.018, 0.15 - i * 0.025, 6)
              .rotateZ(-s * (0.2 + i * 0.25))
              .translate(s * (0.09 + i * 0.085), Y + 0.06 - i * 0.035, 0.04),
            '#e8dcbc',
            B,
          ),
        );
  if (v === 5)
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const q = cone(0.026, 0.18 - i * 0.02, 6)
          .scale(1, 1, 0.35)
          .rotateZ(-s * (0.3 + i * 0.3))
          .translate(s * (0.06 + i * 0.07), Y + 0.06 - i * 0.03, 0.05);
        g.push(i % 2 ? lit(q, L, 1.3) : part(q, '#c83a18', { emis: 0.35, pat: PAT.FEATHER }));
      }
  if (v === 6)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        g.push(lit(oct(0.026 - i * 0.004, 1.8).translate(s * (0.1 + i * 0.085), Y + 0.045 - i * 0.03, 0.04), L, 1.8));
  if (v >= 3) g.push(part(box(0.012, 0.2, 0.012).translate(0, 0.2, 0.068), L.glow, { pat: PAT.BLADE }));
  return merge(g);
}

// ------------------------------------------------------------------ what the other hand and the string hold
/** The twin of a blade in the left hand, or the string of a bow: from the tips to one point at z = -1, stretched by the animation. */
export function offhand(L: Look): G | null {
  if (L.k === 'dagger' || L.k === 'claw') {
    const g = (L.k === 'dagger' ? dagger : claw)(L),
      n = g.attributes.position.count;
    // Mirrored left to right, with the corners of each triangle in the opposite order so that it still faces out
    for (const [name, size] of [
      ['position', 3],
      ['normal', 3],
      ['aCol', 3],
      ['aMat', 4],
    ] as const) {
      const a = g.attributes[name].array;
      if (size === 3 && name !== 'aCol') for (let i = 0; i < n; i++) a[i * 3] *= -1;
      for (let t = 0; t < n; t += 3)
        for (let c = 0; c < size; c++) {
          const p = (t + 1) * size + c,
            q = (t + 2) * size + c,
            k = a[p];
          a[p] = a[q];
          a[q] = k;
        }
    }
    return g;
  }
  if (L.k !== 'bow') return null;
  const o: PartOpts = L.v >= 5 ? { emis: 0.9 } : {},
    col = L.v >= 5 ? (L.ember ?? '#e8e0cc') : '#ece6d6';
  return merge(
    [-1, 1].map((s) => {
      const len = Math.hypot(BOW_TIP, 1);
      return part(
        new THREE.CylinderGeometry(0.0045, 0.0045, len, 5)
          .rotateX(Math.atan2(-s, BOW_TIP) + (s < 0 ? Math.PI : 0))
          .translate(0, (s * BOW_TIP) / 2, -0.5),
        col,
        o,
      );
    }),
  );
}
/** Nock at the origin, point along +Y. */
export function arrow(L: Look): G | null {
  if (L.k !== 'bow' && L.k !== 'crossbow') return null;
  if (L.k === 'crossbow' && L.v <= 0) return part(sph(0.026, 8, 6).translate(0, 0.02, 0), '#8a8a88', H);
  const len = L.k === 'bow' ? 0.74 : 0.42,
    v = L.v,
    g: G[] = [
      part(
        cyl(0.007, 0.007, len - 0.05, 6).translate(0, len / 2 - 0.02, 0),
        v === 6 ? '#cfeee8' : v === 5 ? '#3a1816' : '#b08a58',
        v === 6 ? M : P,
      ),
    ];
  if (v < 0) g.push(part(cyl(0.034, 0.012, 0.035, 10).translate(0, len - 0.03, 0), '#d8483a'));
  else {
    const tip = cone(v >= 3 ? 0.024 : 0.019, 0.09, 4)
      .scale(1, 1, 0.45)
      .translate(0, len - 0.045, 0);
    g.push(v >= 5 ? lit(tip, L, 1.6) : part(tip, v ? '#c4ccd6' : '#8a8478', v ? S : B));
  }
  const f = [L.cloth, dark(L.cloth, 1.3), '#f0ead8'];
  for (let i = 0; i < 3; i++)
    g.push(
      part(
        box(0.004, 0.11, 0.036)
          .translate(0, 0.085, 0.02)
          .rotateY(i * 2.094),
        v === 5 ? '#ff7a2a' : v === 6 ? '#5affc8' : f[i],
        v >= 5 ? { emis: 0.8 } : { pat: PAT.FEATHER },
      ),
    );
  return merge(g);
}
