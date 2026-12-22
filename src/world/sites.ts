import * as THREE from 'three';
import { merge, part, PAT, roughen, type PartOpts } from '../engine/util';
import { V, type Kit } from './kit';
import { heightAt, waterDepth } from './terrain';

/** Landmarks. Each gives one place on a map something to be remembered by. */
type G = THREE.BufferGeometry;
type C3 = [number, number, number];
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z),
  cyl = (a: number, b: number, h: number, n = 10, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open),
  sph = (r: number, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h),
  tor = (r: number, t: number, n = 16, arc = 6.2832) => new THREE.TorusGeometry(r, t, 6, n, arc);
const ST: PartOpts = { pat: PAT.STONE },
  BR: PartOpts = { pat: PAT.BRICK },
  PL: PartOpts = { pat: PAT.PLANK },
  BK: PartOpts = { pat: PAT.BARK },
  CL: PartOpts = { pat: PAT.CLOTH },
  IR: PartOpts = { metal: 0.8 };
/** Turn a local offset by a heading, the same way `add` turns geometry. */
const off = (x: number, z: number, ry: number, dx: number, dz: number): [number, number] => [
  x + dx * Math.cos(ry) + dz * Math.sin(ry),
  z - dx * Math.sin(ry) + dz * Math.cos(ry),
];

/** Travellers' camp: two tents, a fire, logs to sit on and what they left behind. */
export function camp(k: Kit, x: number, z: number, cloth = '#8a4a3a', fire: C3 = [3, 1.35, 0.4]) {
  const tent = (c: string) => {
    const s = new THREE.BufferGeometry(),
      A = [-1.1, 0, 1.3],
      B = [1.1, 0, 1.3],
      C = [0, 1.75, 1.1],
      D = [-1.1, 0, -1.3],
      E = [1.1, 0, -1.3],
      F = [0, 1.75, -1.1];
    s.setAttribute('position', new THREE.Float32BufferAttribute([A, C, F, A, F, D, B, E, F, B, F, C, D, F, E].flat(), 3));
    s.computeVertexNormals();
    return merge([
      part(s, c, CL),
      part(cyl(0.04, 0.05, 2.0, 6).translate(0, 1.0, 1.12), '#5a3f28', PL),
      part(
        cyl(0.035, 0.035, 2.5, 6)
          .rotateX(Math.PI / 2)
          .translate(0, 1.77, 0),
        '#5a3f28',
        PL,
      ),
      part(box(0.9, 0.12, 1.7).translate(0, 0.07, 0.1), '#6a5a44', CL),
    ]);
  };
  for (const [dx, dz, ry, c] of [
    [-3.2, -1.2, 0.9, cloth],
    [-0.4, -3.6, 0.35, '#77704e'],
  ] as [number, number, number, string][]) {
    k.add(tent(c), x + dx, z + dz, { ry });
    k.block(x + dx, z + dz, 1.25);
  }
  const f = [0, 1, 2, 3, 4, 5, 6].map((i) =>
    part(
      roughen(new THREE.IcosahedronGeometry(0.15, 1), 0.5, 5, i * 7).translate(Math.cos(i * 0.9) * 0.52, 0.07, Math.sin(i * 0.9) * 0.52),
      '#6d6a68',
      { pat: PAT.STONE, flat: true },
    ),
  );
  for (let i = 0; i < 4; i++)
    f.push(
      part(
        cyl(0.05, 0.07, 0.8, 6)
          .rotateZ(1.05)
          .rotateY(i * 1.57)
          .translate(0, 0.22, 0),
        '#3a2418',
        BK,
      ),
    );
  f.push(part(new THREE.ConeGeometry(0.22, 0.62, 6).translate(0, 0.4, 0), '#ff9a3a', { emis: 2.6 }));
  f.push(part(new THREE.ConeGeometry(0.12, 0.42, 5).translate(0.1, 0.5, 0.05), '#ffd27a', { emis: 3 }));
  k.add(merge(f), x, z);
  k.block(x, z, 0.65);
  k.lamp(x, 0.9, z, 7, fire, 0.2);
  k.smokes.push(V(x, heightAt(x, z) + 1.0, z));
  for (const [dx, dz, ry] of [
    [1.7, -0.6, 1.5],
    [0.3, 1.8, 0.1],
  ]) {
    k.add(
      part(
        cyl(0.2, 0.22, 1.6, 9)
          .rotateZ(Math.PI / 2)
          .translate(0, 0.18, 0),
        '#6a4a30',
        BK,
      ),
      x + dx,
      z + dz,
      { ry },
    );
    k.block(x + dx, z + dz, 0.4);
  }
  cart(k, x + 3.4, z - 3.4, 2.4);
  k.add(part(box(0.55, 0.5, 0.5).translate(0, 0.25, 0), '#7a5a36', PL), x - 1.7, z + 0.9, { ry: 0.4 });
  k.add(part(cyl(0.24, 0.22, 0.6, 10).translate(0, 0.3, 0), '#6a4526', PL), x - 2.3, z + 0.5);
}
export function cart(k: Kit, x: number, z: number, ry: number, load = '#c9a45a') {
  const g = [
    part(box(1.1, 0.1, 1.9).translate(0, 0.62, 0), '#74532f', PL),
    ...[-1, 1].flatMap((s) => [
      part(box(0.07, 0.4, 1.9).translate(s * 0.55, 0.86, 0), '#6a4a2a', PL),
      part(
        tor(0.44, 0.055, 14)
          .rotateY(Math.PI / 2)
          .translate(s * 0.68, 0.46, 0.1),
        '#4a3220',
        PL,
      ),
      part(box(0.05, 0.84, 0.07).translate(s * 0.68, 0.46, 0.1), '#5a3f26', PL),
      part(box(0.05, 0.07, 0.84).translate(s * 0.68, 0.46, 0.1), '#5a3f26', PL),
      part(
        cyl(0.035, 0.035, 1.5, 6)
          .rotateX(Math.PI / 2 - 0.3)
          .translate(s * 0.4, 0.42, 1.55),
        '#5a3f26',
        PL,
      ),
    ]),
    part(roughen(sph(0.62).scale(0.8, 0.5, 1.2), 0.3, 3, 4).translate(0, 0.86, -0.1), load, { pat: PAT.HIDE }),
  ];
  k.add(merge(g), x, z, { ry });
  k.block(x, z, 1.0);
}
/** Ring of leaning stones with carved light in them. */
export function stones(k: Kit, x: number, z: number, r: number, n: number, rune: string, light: C3, col = '#7d8784', gapAt = 0.785) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283,
      px = x + Math.cos(a) * r,
      pz = z + Math.sin(a) * r;
    // Leave the side facing the camera open.
    if (Math.abs(Math.atan2(Math.sin(a - gapAt), Math.cos(a - gapAt))) < 0.75) continue;
    const h = k.rnd(1.7, 2.9),
      g = [
        part(roughen(new THREE.BoxGeometry(0.8, h, 0.46, 3, 6, 2), 0.16, 1.6, i * 11).translate(0, h / 2, 0), col, {
          pat: PAT.STONE,
          flat: true,
        }),
        part(box(0.1, h * 0.36, 0.06).translate(0, h * 0.56, 0.24), rune, { pat: PAT.RUNE, emis: 1.7 }),
        part(box(0.34, 0.09, 0.06).translate(0, h * (i % 2 ? 0.7 : 0.5), 0.24), rune, { pat: PAT.RUNE, emis: 1.7 }),
      ];
    k.add(merge(g), px, pz, { ry: -a - Math.PI / 2, rz: k.rnd(-0.12, 0.12), y: -0.1 });
    k.block(px, pz, 0.55);
    if (i % 3 === 0) k.lamp(px * 0.9 + x * 0.1, 1.2, pz * 0.9 + z * 0.1, 3.6, light);
  }
}
/** The oldest tree in the wood: roots like walls, lanterns in the branches. */
export function oldOak(k: Kit, x: number, z: number, s = 1) {
  const bark = '#5d4530',
    H = 7.6 * s,
    { g, top } = k.trunk(H, 1.25 * s, 0.7, bark, 0.12),
    gs = [g];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283 + 0.3,
      l = k.rnd(2.2, 3.8) * s,
      m = V(Math.cos(a) * l * 0.5, 0.42 * s, Math.sin(a) * l * 0.5),
      e = V(Math.cos(a + 0.25) * l, -0.12, Math.sin(a + 0.25) * l);
    gs.push(
      k.limb(V(Math.cos(a) * 0.7 * s, 1.25 * s, Math.sin(a) * 0.7 * s), m, 0.46 * s, 0.3 * s, bark, BK),
      k.limb(m, e, 0.31 * s, 0.09, bark, BK),
    );
  }
  const y = heightAt(x, z) - 0.2,
    n = 10,
    q = k.mobile ? 0.6 : 1,
    G = ['#3c7a2c', '#4f8c30', '#6a9a34', '#2f6b35'];
  k.leaves.blob(V(x + top.x, y + top.y + 1.2, z + top.z), 3.1 * s, (260 * q) | 0, 0.85, G[1]);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283,
      l = k.rnd(3.0, 4.8) * s,
      b = V(top.x * 0.8 + Math.cos(a) * l, H * k.rnd(0.84, 1.1), top.z * 0.8 + Math.sin(a) * l);
    gs.push(k.limb(V(top.x * 0.6, H * 0.72, top.z * 0.6), b, 0.42 * s, 0.12, bark, BK));
    k.leaves.blob(V(x + b.x, y + b.y + 0.3, z + b.z), k.rnd(1.6, 2.3) * s, (120 * q) | 0, 0.8, k.pick(G));
    if (i % 2) {
      const L = k.rnd(1.6, 2.6);
      gs.push(
        part(cyl(0.012, 0.012, L, 4).translate(b.x * 0.8, b.y - L / 2, b.z * 0.8), '#3a3026'),
        part(box(0.2, 0.28, 0.2).translate(b.x * 0.8, b.y - L - 0.12, b.z * 0.8), '#ffc46a', { emis: 2.4, pat: PAT.WINDOW }),
        part(new THREE.ConeGeometry(0.18, 0.14, 4).translate(b.x * 0.8, b.y - L + 0.08, b.z * 0.8), '#33302c', IR),
      );
      k.lamp(x + b.x * 0.8, b.y - L - 0.2, z + b.z * 0.8, 5, [2.2, 1.35, 0.5], 0.06);
    }
  }
  k.raw(merge(gs).translate(x, y, z), x, z);
  k.block(x, z, 1.75 * s);
}
/** Broken temple: a stair, two rows of columns and a god without a face. */
export function temple(k: Kit, x: number, z: number, ry: number, rune = '#ffd36a', light: C3 = [2.2, 1.5, 0.5], col = '#97937f') {
  const g: G[] = [];
  for (let i = 0; i < 3; i++) g.push(part(box(8.6 - i * 0.9, 0.16, 5.4 - i * 0.9).translate(0, 0.06 + i * 0.15, 0), col, ST));
  g.push(
    part(roughen(new THREE.BoxGeometry(1.5, 1.0, 1.2, 3, 2, 3), 0.05, 2, 3).translate(0, 0.95, -0.6), col, ST),
    part(roughen(new THREE.CylinderGeometry(0.34, 0.62, 1.7, 10, 4), 0.15, 2, 6).translate(0, 2.25, -0.6), col, {
      pat: PAT.STONE,
      flat: true,
    }),
    part(roughen(sph(0.62).scale(1.15, 0.6, 0.8), 0.2, 2, 5).translate(0, 2.95, -0.6), col, { pat: PAT.STONE, flat: true }),
    part(roughen(sph(0.34), 0.25, 3, 2).translate(0, 3.42, -0.5), col, { pat: PAT.STONE, flat: true }),
    part(tor(0.66, 0.05, 22).translate(0, 3.5, -0.75), rune, { pat: PAT.RUNE, emis: 1.8 }),
    ...[-1, 1].map((s) =>
      part(
        cyl(0.09, 0.12, 1.2, 7)
          .rotateX(-1.0)
          .translate(s * 0.55, 2.5, -0.1),
        col,
        ST,
      ),
    ),
    part(sph(0.2, 10, 8).translate(0, 2.35, 0.42), rune, { emis: 2.2 }),
  );
  k.add(merge(g), x, z, { ry });
  const [bx, bz] = off(x, z, ry, 0, -0.6);
  k.block(bx, bz, 1.1);
  const [lx, lz] = off(x, z, ry, 0, 0.6);
  k.lamp(lx, 2.5, lz, 6, light, 0.05);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const [px, pz] = off(x, z, ry, s * 3.7, -2.6 + i * 2.3);
      k.pillar(px, pz, [3.6, 2.9, 1.3, 2.2][(i + (s > 0 ? 1 : 0)) % 4], k.rnd(-0.06, 0.06), col);
    }
}
/** Flat leaves on still water, some in flower. */
export function lilies(k: Kit, x: number, z: number, r: number, n: number, bloom: string, glow = 0) {
  for (let i = 0; i < n; i++) {
    const a = k.R() * 6.283,
      d = Math.sqrt(k.R()) * r,
      px = x + Math.cos(a) * d,
      pz = z + Math.sin(a) * d;
    if (waterDepth(px, pz) < 0.12) continue;
    const y = -0.1 - heightAt(px, pz),
      s = k.rnd(0.55, 1.2);
    k.inst(
      'lily',
      () => part(new THREE.CircleGeometry(0.3, 11, 0.3, 5.7).rotateX(-Math.PI / 2), '#ffffff'),
      px,
      pz,
      { y, ry: k.R() * 6.28, s },
      k.pick(['#3a7a42', '#4a8a3a', '#2f6a4a']),
    );
    if (k.R() < 0.3)
      k.inst(
        'bloom' + bloom,
        () =>
          merge(
            [0, 1, 2, 3, 4, 5].map((j) =>
              part(
                new THREE.ConeGeometry(0.055, 0.2, 4)
                  .translate(0, 0.1, 0)
                  .rotateZ(0.75)
                  .rotateY(j * 1.047),
                bloom,
                { emis: glow },
              ),
            ),
          ),
        px,
        pz,
        { y: y + 0.02, s },
      );
  }
}
/** Hollow log bridging the moss, with shelves of fungus. */
export function hollowLog(k: Kit, x: number, z: number, ry: number, L = 5, shelf = '#d98a4a') {
  const g = [
    part(
      roughen(new THREE.CylinderGeometry(0.52, 0.62, L, 14, 8, true), 0.22, 1.4, 5)
        .rotateZ(Math.PI / 2)
        .translate(0, 0.42, 0),
      '#5f4732',
      BK,
    ),
    part(
      roughen(new THREE.CylinderGeometry(0.4, 0.48, L, 12, 2, true), 0.1, 1.4, 5)
        .rotateZ(Math.PI / 2)
        .translate(0, 0.42, 0),
      '#1c130e',
    ),
  ];
  for (let i = 0; i < 7; i++)
    g.push(
      part(cyl(k.rnd(0.14, 0.26), 0.05, 0.07, 10).translate(k.rnd(-L * 0.42, L * 0.42), k.rnd(0.55, 0.9), k.rnd(0.3, 0.55)), shelf, {
        emis: 0.35,
      }),
    );
  k.add(merge(g), x, z, { ry });
  for (let i = -2; i <= 2; i++) k.block(...off(x, z, ry, (i / 2) * (L / 2 - 0.4), 0), 0.62);
}
/** Roofless chapel: three walls, tall windows, benches nobody sits on. */
export function chapel(k: Kit, x: number, z: number, ry: number, glass = '#7fb2ff', light: C3 = [0.5, 1.0, 2.2], col = '#5c6373') {
  const g: G[] = [],
    W = 7.4,
    D = 6.4,
    wall = (w: number, h: number, dx: number, dz: number, a: number) => {
      g.push(
        part(
          box(w, h, 0.5)
            .translate(0, h / 2, 0)
            .rotateY(a)
            .translate(dx, 0, dz),
          col,
          BR,
        ),
      );
      g.push(
        part(
          box(w + 0.1, 0.18, 0.66)
            .translate(0, h, 0)
            .rotateY(a)
            .translate(dx, 0, dz),
          '#6d7484',
          ST,
        ),
      );
      const n = Math.max(2, Math.round(w / 1.1));
      for (let i = 0; i < n; i++)
        k.block(...off(x, z, ry, dx + Math.cos(a) * (i / (n - 1) - 0.5) * w, dz - Math.sin(a) * (i / (n - 1) - 0.5) * w), 0.5);
    };
  wall(2.3, 4.2, -W / 2 + 1.1, -D / 2, 0);
  wall(2.3, 3.4, W / 2 - 1.1, -D / 2, 0);
  wall(2.2, 3.7, -W / 2, -D / 2 + 1.2, Math.PI / 2);
  wall(1.7, 2.2, -W / 2, D / 2 - 1.4, Math.PI / 2);
  wall(2.0, 2.7, W / 2, -D / 2 + 1.1, Math.PI / 2);
  wall(1.2, 1.2, W / 2, D / 2 - 1.2, Math.PI / 2);
  // the great window
  g.push(
    part(box(2.6, 1.1, 0.5).translate(0, 0.55, -D / 2), col, BR),
    part(box(2.1, 3.0, 0.08).translate(0, 2.6, -D / 2), glass, { pat: PAT.WINDOW, emis: 1.5 }),
    part(
      cyl(1.05, 1.05, 0.08, 20)
        .rotateX(Math.PI / 2)
        .translate(0, 4.1, -D / 2),
      glass,
      { pat: PAT.WINDOW, emis: 1.5 },
    ),
    part(tor(1.12, 0.13, 20, Math.PI).translate(0, 4.1, -D / 2), '#6d7484', ST),
    ...[-1.1, 0, 1.1].map((q) => part(box(0.13, q ? 3.0 : 4.0, 0.2).translate(q, q ? 2.6 : 3.1, -D / 2), '#6d7484', ST)),
    ...[1.8, 2.9].map((q) => part(box(2.2, 0.08, 0.16).translate(0, q, -D / 2), '#4a5060', ST)),
  );
  for (let i = 0; i < 2; i++) k.block(...off(x, z, ry, i - 0.5, -D / 2), 0.55);
  for (const s of [-1, 1])
    for (let i = 0; i < 2; i++) {
      if (s > 0 && i) continue;
      const dx = s * 2.1,
        dz = 0.4 + i * 1.6;
      g.push(
        part(box(1.8, 0.1, 0.42).translate(dx, 0.46, dz), '#4d3a2c', PL),
        part(box(1.8, 0.45, 0.08).translate(dx, 0.75, dz + 0.2), '#4d3a2c', PL),
        ...[-0.75, 0.75].map((q) => part(box(0.09, 0.46, 0.4).translate(dx + q, 0.23, dz), '#3f2f24', PL)),
      );
      k.block(...off(x, z, ry, dx - 0.5, dz), 0.42);
      k.block(...off(x, z, ry, dx + 0.5, dz), 0.42);
    }
  g.push(
    part(box(1.6, 0.9, 0.7).translate(0, 0.45, -1.7), '#7a8192', ST),
    part(box(1.8, 0.12, 0.85).translate(0, 0.95, -1.7), '#8a91a2', ST),
  );
  k.block(...off(x, z, ry, 0, -1.7), 0.8);
  k.add(merge(g), x, z, { ry, y: -0.08 });
  k.lamp(...lampAt(off(x, z, ry, 0, -D / 2 + 1.4), 2.6), 8, light, 0.03);
  k.candles(...off(x, z, ry, -0.9, -1.0), 6);
  k.candles(...off(x, z, ry, 1.0, -1.1), 5);
}
const lampAt = ([x, z]: [number, number], y: number): [number, number, number] => [x, y, z];
/** The bones of something that should have stayed buried. */
export function giantBones(
  k: Kit,
  x: number,
  z: number,
  ry: number,
  s = 1,
  col = '#cfc6ae',
  eye = '#7fb2ff',
  light: C3 = [0.4, 0.9, 2.2],
  pat: number = PAT.BONE,
) {
  const n = 6,
    B = { pat } as PartOpts;
  for (let i = 0; i < n; i++) {
    const h = (3.4 - Math.abs(i - 2) * 0.45) * s;
    for (const q of [-1, 1]) {
      const [px, pz] = off(x, z, ry, q * 1.9 * s, -i * 1.35 * s);
      k.rib(px, pz, h, ry + (q > 0 ? Math.PI : 0), col, pat, 1.25);
    }
    k.add(part(roughen(sph(0.3 * s, 8, 6), 0.3, 3, i), col, { pat, flat: true }), ...off(x, z, ry, 0, -i * 1.35 * s), { y: 0.05 });
  }
  const g = [
    part(roughen(sph(1.0, 16, 12).scale(1, 0.92, 1.12), 0.12, 2, 4).translate(0, 0.95, 0), col, B),
    part(roughen(new THREE.BoxGeometry(1.05, 0.5, 1.0, 3, 2, 3), 0.1, 2, 4).translate(0, 0.42, 0.85), col, B),
    ...[-1, 1].flatMap((q) => [
      part(sph(0.28, 10, 8).translate(q * 0.4, 1.0, 0.86), '#07070a'),
      part(sph(0.1, 7, 6).translate(q * 0.4, 1.0, 1.06), eye, { emis: 2.6 }),
      part(
        new THREE.ConeGeometry(0.14, 1.1, 6)
          .rotateX(-0.7)
          .rotateZ(-q * 0.7)
          .translate(q * 0.85, 1.75, -0.2),
        col,
        B,
      ),
    ]),
    part(new THREE.ConeGeometry(0.12, 0.26, 4).rotateX(Math.PI).translate(0, 0.78, 1.13), '#07070a'),
    ...[-2, -1, 0, 1, 2].map((q) => part(new THREE.ConeGeometry(0.07, 0.24, 5).rotateX(Math.PI).translate(q * 0.2, 0.18, 1.32), col, B)),
  ];
  const [hx, hz] = off(x, z, ry, 0, 2.6 * s);
  k.add(merge(g), hx, hz, { ry, s: s * 1.15, y: -0.1 });
  k.block(hx, hz, 1.25 * s);
  k.lamp(...lampAt(off(x, z, ry, 0, 4.1 * s), 1.1), 4.5, light);
}
/** Mine rails following a line of points, with a cart left on them. */
export function rails(k: Kit, pts: [number, number][], carts: number[] = []) {
  let run = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1],
      [bx, bz] = pts[i],
      L = Math.hypot(bx - ax, bz - az),
      a = Math.atan2(bx - ax, bz - az);
    for (; run < L; run += 0.62) {
      const t = run / L,
        x = ax + (bx - ax) * t,
        z = az + (bz - az) * t;
      if (waterDepth(x, z) > 0.02) continue;
      k.inst(
        'tie',
        () => part(box(1.35, 0.09, 0.2).translate(0, 0.03, 0), '#ffffff', PL),
        x,
        z,
        { ry: a + k.rnd(-0.06, 0.06) },
        k.pick(['#4a3526', '#3d2b20', '#54402e']),
      );
      k.inst('rail', () => merge([-1, 1].map((s) => part(box(0.07, 0.1, 0.66).translate(s * 0.46, 0.12, 0), '#7a7480', IR))), x, z, {
        ry: a,
      });
    }
    run -= L;
  }
  for (const c of carts) {
    const i = Math.min(pts.length - 2, c),
      x = (pts[i][0] + pts[i + 1][0]) / 2,
      z = (pts[i][1] + pts[i + 1][1]) / 2;
    k.add(
      merge([
        part(box(0.95, 0.62, 1.35).translate(0, 0.72, 0), '#4a4650', { metal: 0.5 }),
        part(box(1.06, 0.09, 1.46).translate(0, 1.04, 0), '#6a6470', IR),
        part(roughen(sph(0.55, 9, 6).scale(0.75, 0.5, 1.1), 0.6, 3, c), '#2c2220', { pat: PAT.HIDE, flat: true }).translate(0, 1.05, 0),
        ...[0, 1, 2, 3].map((j) =>
          part(new THREE.OctahedronGeometry(0.13).translate((j % 2 ? 1 : -1) * 0.2, 1.3, (j - 1.5) * 0.28), '#ff8a34', {
            emis: 1.8,
            flat: true,
          }),
        ),
        ...[-1, 1].flatMap((s) =>
          [-0.42, 0.42].map((q) =>
            part(
              cyl(0.2, 0.2, 0.09, 10)
                .rotateZ(Math.PI / 2)
                .translate(s * 0.46, 0.27, q),
              '#2c2a32',
              IR,
            ),
          ),
        ),
      ]),
      x,
      z,
      { ry: Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) },
    );
    k.block(x, z, 0.85);
    k.lamp(x, 1.4, z, 3, [2, 0.8, 0.2]);
  }
}
/** Timber frame holding up a roof that is no longer there. */
export function propping(k: Kit, x: number, z: number, ry: number, w = 5, lamp = true) {
  const g = [
    ...[-1, 1].flatMap((s) => [
      part(box(0.34, 3.5, 0.34).translate(s * w * 0.5, 1.7, 0), '#5a4029', PL),
      part(
        box(0.22, 1.2, 0.22)
          .rotateZ(s * 0.75)
          .translate(s * (w * 0.5 - 0.42), 3.0, 0),
        '#4c3622',
        PL,
      ),
      part(box(0.44, 0.16, 0.44).translate(s * w * 0.5, 0.08, 0), '#3a3a42', IR),
    ]),
    part(box(w + 1.1, 0.36, 0.38).translate(0, 3.55, 0), '#634831', PL),
  ];
  if (lamp)
    g.push(
      part(cyl(0.015, 0.015, 0.7, 4).translate(0.4, 3.1, 0), '#222'),
      part(box(0.22, 0.3, 0.22).translate(0.4, 2.65, 0), '#ffb45a', { pat: PAT.WINDOW, emis: 2.5 }),
    );
  k.add(merge(g), x, z, { ry });
  for (const s of [-1, 1]) k.block(...off(x, z, ry, s * w * 0.5, 0), 0.3);
  if (lamp) k.lamp(...lampAt(off(x, z, ry, 0.4, 0), 2.4), 6, [2.7, 1.3, 0.4], 0.1);
}
/** Brick smelter with a mouth of fire. */
export function furnace(k: Kit, x: number, z: number, ry: number, s = 1) {
  k.add(
    merge([
      part(cyl(1.5, 2.1, 4.6, 10).translate(0, 2.2, 0), '#4a3632', BR),
      part(cyl(1.7, 1.5, 0.4, 10).translate(0, 4.6, 0), '#5a4640', BR),
      part(cyl(1.3, 1.3, 0.1, 10).translate(0, 4.78, 0), '#ffb347', { emis: 3 }),
      part(box(1.4, 1.5, 0.6).translate(0, 0.8, 1.7), '#1a0c08'),
      part(box(1.1, 0.7, 0.62).translate(0, 0.55, 1.75), '#ff7a24', { emis: 3 }),
      part(
        tor(1.9, 0.09, 20)
          .rotateX(Math.PI / 2)
          .translate(0, 1.7, 0),
        '#3a3a42',
        IR,
      ),
      part(
        tor(1.72, 0.09, 20)
          .rotateX(Math.PI / 2)
          .translate(0, 3.2, 0),
        '#3a3a42',
        IR,
      ),
    ]),
    x,
    z,
    { ry, s },
  );
  k.block(x, z, 2.3 * s);
  k.lamp(...lampAt(off(x, z, ry, 0, 2.6 * s), 1.0), 7, [3.0, 1.1, 0.25], 0.15);
  k.smokes.push(V(x, heightAt(x, z) + 5 * s, z));
}
/** Four pillars, heavy chains, and the ring they were forged to hold. */
export function chainHall(k: Kit, x: number, z: number, r: number, glow = '#ff7a2a') {
  const link = () => part(new THREE.TorusGeometry(0.16, 0.05, 5, 10).scale(1, 1.5, 1), '#ffffff', IR);
  for (let i = 0; i < 4; i++) {
    const a = 0.785 + i * 1.571 + 0.785,
      px = x + Math.cos(a) * r,
      pz = z + Math.sin(a) * r;
    k.add(
      merge([
        part(box(1.5, 0.5, 1.5).translate(0, 0.2, 0), '#4a3f40', BR),
        part(roughen(new THREE.CylinderGeometry(0.52, 0.66, 5.4, 6, 5), 0.08, 1.4, i * 5).translate(0, 3, 0), '#3d3436', {
          pat: PAT.STONE,
          flat: true,
        }),
        part(box(1.3, 0.4, 1.3).translate(0, 5.7, 0), '#4a3f40', BR),
        part(box(0.14, 1.6, 0.1).translate(0, 2.6, 0.6), glow, { pat: PAT.RUNE, emis: 2.2 }),
      ]),
      px,
      pz,
      { ry: -a + Math.PI / 2 + Math.PI },
    );
    k.block(px, pz, 0.95);
    const n = 13;
    for (let j = 1; j < n; j++) {
      const t = j / n,
        d = r * (1 - t * 0.7),
        y = 5.2 - Math.sin(t * 1.57) * 1.3 - Math.sin(t * Math.PI) * 0.7;
      k.inst('link', link, x + Math.cos(a) * d, z + Math.sin(a) * d, { y, ry: -a + (j % 2 ? 1.57 : 0), rz: 1.1 }, '#4a4a56');
    }
  }
  const R0 = r * 0.3;
  k.add(
    merge([
      part(tor(R0, 0.2, 28).rotateX(Math.PI / 2), '#565664', IR),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
        part(box(0.12, 0.44, 0.14).translate(Math.cos(i * 0.785) * R0, 0, Math.sin(i * 0.785) * R0), glow, { pat: PAT.RUNE, emis: 2.4 }),
      ),
    ]),
    x,
    z,
    { y: 3.7 },
  );
  k.lamp(x, 3.4, z, 8, [2.6, 0.9, 0.2], 0.08);
}
/** An eye on a stalk of stone, following nobody. */
export function eyeStatue(k: Kit, x: number, z: number, h: number, ry = 0.785, iris = '#ff4a9a', light: C3 = [2.2, 0.4, 1.6]) {
  k.add(
    merge([
      part(cyl(0.8, 1.0, 0.3, 8).translate(0, 0.1, 0), '#2a2638', ST),
      part(roughen(new THREE.CylinderGeometry(0.2, 0.52, h, 9, 7), 0.35, 1.5, x + z).translate(0, h / 2, 0), '#241f33', {
        pat: PAT.STONE,
        flat: true,
      }),
      ...[-1, 0, 1].map((i) =>
        part(
          new THREE.ConeGeometry(0.1, 0.9, 5)
            .translate(0, 0.45, 0)
            .rotateZ(i * 0.8)
            .translate(i * 0.2, h + 0.55, -0.25),
          '#2e2842',
          { pat: PAT.STONE, flat: true },
        ),
      ),
      part(sph(0.62, 18, 14).translate(0, h + 0.4, 0), '#c9b8cc', { pat: PAT.BONE }),
      part(
        sph(0.4, 14, 10)
          .scale(1, 1, 0.45)
          .translate(0, h + 0.4, 0.46),
        iris,
        { emis: 1.5 },
      ),
      part(
        sph(0.2, 10, 8)
          .scale(0.5, 1.2, 0.4)
          .translate(0, h + 0.4, 0.62),
        '#07030c',
      ),
      part(new THREE.SphereGeometry(0.68, 18, 8, 0, 6.3, 0, 1.15).translate(0, h + 0.4, 0), '#2e2842', { pat: PAT.HIDE }),
    ]),
    x,
    z,
    { ry },
  );
  k.block(x, z, 0.85);
  k.lamp(...lampAt(off(x, z, ry, 0, 1), h * 0.8), 5, light, 0.06);
}
/** Arch of a bridge that ends in the air, and pieces that never fell. */
export function brokenArch(k: Kit, x: number, z: number, ry: number, col = '#2b2639', rune = '#d05aff') {
  const g: G[] = [],
    n = 11;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1),
      a = Math.PI * (1 - t * 0.72),
      px = Math.cos(a) * 4,
      py = Math.sin(a) * 4.4,
      gap = i > 7 ? (i - 7) * 0.35 : 0;
    g.push(
      part(
        roughen(new THREE.BoxGeometry(1.25, 0.95, 1.5, 2, 2, 2), 0.08, 2, i * 3)
          .rotateZ(a - Math.PI / 2)
          .translate(px + gap, py + gap * 0.6, 0),
        col,
        ST,
      ),
    );
    if (i % 2)
      g.push(
        part(
          box(0.16, 0.5, 1.56)
            .rotateZ(a - Math.PI / 2)
            .translate(px + gap, py + gap * 0.6, 0),
          rune,
          { pat: PAT.RUNE, emis: 1.7 },
        ),
      );
  }
  k.add(merge(g), x, z, { ry, y: -0.4 });
  k.block(...off(x, z, ry, -4, 0), 1.0);
  k.lamp(...lampAt(off(x, z, ry, -2, 1), 2), 5, [1.2, 0.35, 2.3]);
}
/** A hoard: coins in drifts, a crown, and what is left of the last visitor. */
export function hoard(k: Kit, x: number, z: number, light: C3 = [2.4, 1.7, 0.5]) {
  for (const [dx, dz, s] of [
    [0, 0, 1],
    [1.2, 0.5, 0.6],
    [-1, 0.7, 0.55],
    [0.4, -1.1, 0.7],
  ])
    k.add(
      part(roughen(new THREE.SphereGeometry(0.85, 16, 8, 0, 6.3, 0, 1.57).scale(1, 0.42, 1), 0.25, 5, dx * 9), '#a8741c', {
        metal: 0.7,
        pat: 18,
      }),
      x + dx,
      z + dz,
      { s, y: -0.04 },
    );
  for (let i = 0; i < 46; i++) {
    const a = k.R() * 6.283,
      d = 0.35 + k.R() * 1.7;
    k.inst('coin', () => part(cyl(0.085, 0.085, 0.025, 8), '#f0bf4a', { metal: 1 }), x + Math.cos(a) * d, z + Math.sin(a) * d, {
      y: Math.max(0.02, 0.36 - d * 0.3),
      rx: k.rnd(-0.6, 0.6),
      rz: k.rnd(-0.6, 0.6),
      s: k.rnd(0.8, 1.3),
    });
  }
  k.add(
    merge([
      part(cyl(0.24, 0.21, 0.16, 12, true).translate(0, 0.42, 0), '#ffd24a', { metal: 1 }),
      ...[0, 1, 2, 3, 4].map((i) =>
        part(new THREE.ConeGeometry(0.05, 0.16, 4).translate(Math.cos(i * 1.26) * 0.22, 0.56, Math.sin(i * 1.26) * 0.22), '#ffd24a', {
          metal: 1,
        }),
      ),
      ...[0, 1, 2, 3, 4, 5].map((i) =>
        part(
          new THREE.OctahedronGeometry(0.09).translate(Math.cos(i * 1.05) * 0.8, 0.26, Math.sin(i * 1.05) * 0.7),
          ['#ff4a6a', '#4ad0ff', '#7aff8a'][i % 3],
          { emis: 1.1, flat: true },
        ),
      ),
    ]),
    x,
    z,
  );
  k.block(x, z, 1.0);
  k.lamp(x, 2.1, z, 6, [light[0] * 0.42, light[1] * 0.42, light[2] * 0.42], 0.05);
}
/** Banner on a leaning pole. */
export function banner(k: Kit, x: number, z: number, col: string, h = 3.2, ry = 0.785) {
  k.add(
    merge([
      part(cyl(0.05, 0.07, h, 6).translate(0, h / 2, 0), '#4a3a2a', PL),
      part(
        cyl(0.035, 0.035, 1.1, 6)
          .rotateZ(Math.PI / 2)
          .translate(0, h - 0.15, 0.05),
        '#4a3a2a',
        PL,
      ),
      part(new THREE.PlaneGeometry(0.95, 1.6, 3, 5).translate(0, h - 1.0, 0.09), col, { pat: PAT.CLOTH, wind: 0.7 }),
      part(new THREE.OctahedronGeometry(0.1).translate(0, h + 0.08, 0), '#e8b84a', IR),
    ]),
    x,
    z,
    { ry, rz: k.rnd(-0.09, 0.09) },
  );
  k.block(x, z, 0.16);
}
