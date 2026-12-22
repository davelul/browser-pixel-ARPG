import * as THREE from 'three';
import { merge, part, PAT, roughen } from '../engine/util';
import { ball, box, BRICK, canopy, CLOTH, cyl, detail, Frame, GOLD, hang, IRON, lantern, lathe, PLANK, STONE, torus } from './buildings';
import { V, type Kit } from './kit';
import { heightAt } from './terrain';

type G = THREE.BufferGeometry;
const HIDE = { pat: PAT.HIDE },
  WOOD = '#8a6238',
  DARK = '#5a3a20',
  AU = '#d9a441';

export function barrel(k: Kit, x: number, z: number, s = 1, fill?: string) {
  const g = [
    part(
      lathe(
        [
          [0.19, 0],
          [0.235, 0.14],
          [0.268, 0.36],
          [0.235, 0.58],
          [0.2, 0.72],
          [0.17, 0.72],
          [0.17, 0.66],
        ],
        detail.fine ? 16 : 10,
      ),
      '#8a5c36',
      PLANK,
    ),
    ...[
      [0.06, 0.218],
      [0.22, 0.258],
      [0.5, 0.258],
      [0.66, 0.222],
    ].map(([y, r]) => part(new THREE.CylinderGeometry(r, r, 0.045, detail.fine ? 16 : 10, 1, true).translate(0, y, 0), '#3a3e48', IRON)),
    part(new THREE.CircleGeometry(0.18, 12).rotateX(-1.57).translate(0, 0.665, 0), fill ?? '#6a4428', fill ? {} : PLANK),
  ];
  if (fill)
    for (let i = 0; i < 9; i++)
      g.push(part(ball(0.082, [Math.cos(i * 0.8) * (i ? 0.115 : 0), i ? 0.715 : 0.77, Math.sin(i * 0.8) * (i ? 0.115 : 0)]), fill));
  else if (!fill && s < 1.3) g.push(part(cyl(0.03, 0.035, 0.05, 6, [0.07, 0.69, 0.03]), '#3a2614'));
  k.add(merge(g), x, z, { s, ry: k.R() * 6 });
  k.block(x, z, 0.28 * s);
}
export function crate(k: Kit, x: number, z: number, s = 0.6, fill?: string, ry = k.R() * 0.8) {
  const g = [part(box(s - 0.06, s - 0.04, s - 0.06, [0, s / 2, 0]), WOOD, PLANK)];
  for (const f of [-1, 1])
    for (const e of [-1, 1]) {
      g.push(
        part(box(0.1, s, 0.1, [(e * s) / 2 - e * 0.04, s / 2, (f * s) / 2 - f * 0.04]), '#6b4526', PLANK),
        part(box(s - 0.12, 0.09, 0.05, [0, s / 2 + e * (s / 2 - 0.05), (f * s) / 2 - f * 0.02]), '#6b4526', PLANK),
        part(box(0.05, 0.09, s - 0.12, [(f * s) / 2 - f * 0.02, s / 2 + e * (s / 2 - 0.05), 0]), '#6b4526', PLANK),
      );
    }
  // one slanting board on each side
  g.push(
    part(box(s * 1.05, 0.075, 0.04, [0, 0, 0], [0, 0, 0.72]).translate(0, s / 2, s / 2 - 0.02), '#7a5230', PLANK),
    part(box(0.04, 0.075, s * 1.05, [0, 0, 0], [0.72, 0, 0]).translate(s / 2 - 0.02, s / 2, 0), '#7a5230', PLANK),
  );
  if (fill)
    for (let i = 0; i < 9; i++)
      g.push(
        part(
          ball(s * 0.16, [((i % 3) - 1) * s * 0.27, s + 0.02 + (i % 2) * 0.03, (Math.floor(i / 3) - 1) * s * 0.27], [1, 0.92, 1], 9, 7),
          fill,
          HIDE,
        ),
      );
  k.add(merge(g), x, z, { ry });
  k.block(x, z, s * 0.6);
}
export function sack(k: Kit, x: number, z: number, s = 1, fill?: string) {
  const g = [
    part(
      roughen(
        lathe(
          [
            [0, 0],
            [0.24, 0.02],
            [0.3, 0.14],
            [0.27, 0.3],
            [0.16, 0.42],
            [0.1, 0.46],
            [0.17, 0.58],
          ],
          detail.fine ? 14 : 9,
        ),
        0.22,
        4,
        k.R() * 50,
      ),
      '#b09868',
      CLOTH,
    ),
    part(torus(0.115, 0.022, [0, 0, 0], 10).rotateX(1.57).translate(0, 0.46, 0), '#7a5a34'),
  ];
  if (fill)
    for (let i = 0; i < 6; i++) g.push(part(ball(0.06, [Math.cos(i) * 0.08, 0.56 + (i % 2) * 0.03, Math.sin(i) * 0.08]), fill, HIDE));
  k.add(merge(g), x, z, { s, ry: k.R() * 6 });
  k.block(x, z, 0.24 * s);
}
export function pot(k: Kit, x: number, z: number, flower: string, s = 1) {
  const y = heightAt(x, z);
  k.add(
    merge([
      part(
        lathe(
          [
            [0.13, 0],
            [0.16, 0.03],
            [0.21, 0.2],
            [0.23, 0.3],
            [0.275, 0.31],
            [0.275, 0.37],
            [0.22, 0.37],
            [0.2, 0.3],
          ],
          detail.fine ? 16 : 10,
        ),
        '#b0654a',
      ),
      part(new THREE.CircleGeometry(0.22, 10).rotateX(-1.57).translate(0, 0.33, 0), '#2e2018', HIDE),
      part(torus(0.205, 0.014, [0, 0, 0], 14).rotateX(1.57).translate(0, 0.19, 0), '#d8a070'),
    ]),
    x,
    z,
    { s },
  );
  k.leaves.blob(V(x, y + 0.5 * s, z), 0.27 * s, 18, 0.24, '#4a8a2e');
  k.leaves.blob(V(x, y + 0.62 * s, z), 0.27 * s, 18, 0.14, flower);
  k.block(x, z, 0.22 * s);
}
export function bed(fr: Frame, lx: number, lz: number, w: number, d: number, cols: string[], stone = false) {
  const k = fr.k,
    g: G[] = [part(box(w, 0.26, d, [0, 0.13, 0]), '#33241a', HIDE)];
  if (stone) {
    // cut stones with a cap, and a post in each corner
    for (const [side, len] of [
      [0, w],
      [1, d],
    ] as const)
      for (const e of [-1, 1]) {
        const n = Math.max(1, Math.round(len / 0.42));
        for (let i = 0; i < n; i++) {
          const q = ((i + 0.5) / n - 0.5) * len,
            c = k.pick(['#8d8990', '#7f7b84', '#98939a']),
            l = len / n - 0.02,
            o = (e * (side ? w : d)) / 2;
          g.push(part(side ? box(0.16, 0.34, l, [o, 0.17, q]) : box(l, 0.34, 0.16, [q, 0.17, o]), c, STONE));
        }
        g.push(part(side ? box(0.2, 0.07, len, [(e * w) / 2, 0.37, 0]) : box(len, 0.07, 0.2, [0, 0.37, (e * d) / 2]), '#a39ea4', STONE));
      }
    for (const a of [-1, 1])
      for (const b of [-1, 1]) g.push(part(box(0.25, 0.46, 0.25, [(a * w) / 2, 0.23, (b * d) / 2]), '#a39ea4', STONE));
  } else {
    for (const e of [-1, 1])
      g.push(
        part(box(w + 0.12, 0.34, 0.1, [0, 0.16, (e * d) / 2]), '#6b4a2a', PLANK),
        part(box(0.1, 0.34, d + 0.12, [(e * w) / 2, 0.16, 0]), '#6b4a2a', PLANK),
      );
  }
  fr.add(g, lx, lz);
  const nx = Math.max(1, Math.round(w / 0.4)),
    nz = Math.max(1, Math.round(d / 0.4));
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [x, z] = fr.at(lx + ((i + 0.5) / nx - 0.5) * w * 0.94, lz + ((j + 0.5) / nz - 0.5) * d * 0.9),
        y = heightAt(x, z);
      k.leaves.blob(V(x, y + 0.36, z), 0.2, 9, 0.24, k.pick(['#3c7a2c', '#4a8a2e', '#5c9430']));
      k.leaves.blob(V(x, y + 0.5, z), 0.18, 9, 0.13, cols[(i + j * 2) % cols.length]);
    }
  fr.wall(lx, lz, w / 2 + 0.05, d / 2 + 0.05);
}
/** Raised bed in an arc round the origin: a low wall of dressed stone with shrubs behind and flowers in front. */
export function arcBed(k: Kit, r: number, a0: number, a1: number, cols: string[]) {
  const g: G[] = [],
    w = 0.95,
    len = (a1 - a0) * r,
    y = heightAt(Math.cos((a0 + a1) / 2) * r, Math.sin((a0 + a1) / 2) * r),
    cs = ['#7b7f88', '#6e737d', '#858890'],
    at = (a: number, q: number) => [Math.cos(a) * q, Math.sin(a) * q] as const;
  for (const [q, n] of [
    [r - w / 2, Math.round(len / 0.52)],
    [r + w / 2, Math.round(len / 0.58)],
  ])
    for (let i = 0; i < n; i++) {
      const a = a0 + ((i + 0.5) / n) * (a1 - a0),
        [x, z] = at(a, q);
      g.push(
        part(
          box((q * (a1 - a0)) / n - 0.015, 0.5 + k.R() * 0.02, 0.2)
            .rotateY(Math.PI / 2 - a)
            .translate(x, y + 0.2, z),
          k.pick(cs),
          STONE,
        ),
      );
    }
  for (const a of [a0, a1])
    g.push(
      part(
        box(0.24, 0.62, w + 0.24)
          .rotateY(Math.PI / 2 - a)
          .translate(at(a, r)[0], y + 0.26, at(a, r)[1]),
        cs[2],
        STONE,
      ),
    );
  g.push(
    part(
      new THREE.RingGeometry(r - w / 2, r + w / 2, 14, 1, -a1, a1 - a0).rotateX(-Math.PI / 2).translate(0, y + 0.36, 0),
      '#2a211c',
      HIDE,
    ),
  );
  k.raw(merge(g), ...at((a0 + a1) / 2, r));
  const n = Math.round(len / 0.34);
  for (let i = 0; i < n; i++) {
    const a = a0 + ((i + 0.6) / (n + 0.2)) * (a1 - a0),
      [x, z] = at(a, r + 0.18),
      [u, v] = at(a, r - 0.24),
      h = 0.5 + 0.5 * k.R();
    k.leaves.blob(V(x, y + 0.42 + h * 0.3, z), 0.34 + h * 0.14, k.mobile ? 16 : 30, 0.34, k.pick(['#2f5a38', '#3c6b3a', '#28503c']), 1.15);
    k.leaves.blob(V(u, y + 0.5, v), 0.2, 9, 0.17, k.pick(['#3f7040', '#356038']), 1);
    k.leaves.blob(V(u, y + 0.6, v), 0.17, 8, 0.13, cols[i % cols.length], 1);
    if (i % 2 === 0) k.block(...at(a, r), 0.5);
  }
}
export function bench(fr: Frame, lx: number, lz: number, ry = 0) {
  const g: G[] = [0, 1, 2].map((i) => part(box(1.5, 0.06, 0.13, [0, 0.45, -0.14 + i * 0.15]), WOOD, PLANK));
  for (let i = 0; i < 2; i++) g.push(part(box(1.5, 0.12, 0.05, [0, 0.66 + i * 0.18, -0.25 - i * 0.03], [-0.15, 0, 0]), WOOD, PLANK));
  for (const e of [-0.62, 0.62])
    g.push(
      part(box(0.07, 0.45, 0.4, [e, 0.22, 0]), '#2b2e36', IRON),
      part(box(0.06, 0.55, 0.06, [e, 0.7, -0.26], [-0.15, 0, 0]), '#2b2e36', IRON),
      part(torus(0.11, 0.03, [0, 0, 0]).rotateY(1.57).translate(e, 0.58, 0.1), '#2b2e36', IRON),
    );
  fr.add(g, lx, lz, { ry });
  fr.block(lx - 0.45, lz, 0.32);
  fr.block(lx + 0.45, lz, 0.32);
}
/** Long banner on a pole with the lantern emblem. */
export function banner(k: Kit, x: number, z: number, ry: number, col: string, h = 3.6) {
  const s = new THREE.Shape();
  s.moveTo(-0.36, 0);
  s.lineTo(0.36, 0);
  s.lineTo(0.36, -1.75);
  s.lineTo(0, -1.45);
  s.lineTo(-0.36, -1.75);
  const cloth = (w: number, z0: number, c: string) => {
    // rows of vertices let the wind bend the cloth
    const g: G[] = [];
    for (let i = 0; i < 6; i++) g.push(part(box(w, 0.29, 0.03, [0, -0.145 - i * 0.29, z0]), c, CLOTH));
    return g;
  };
  const flag = merge([
    ...cloth(0.76, 0, AU),
    ...cloth(0.64, 0.02, col),
    part(new THREE.OctahedronGeometry(0.17).scale(0.8, 1.35, 0.3).translate(0, -0.8, 0.05), '#ffd98a', { emis: 0.8, flat: true }),
    part(torus(0.27, 0.03, [0, -0.8, 0.05], 16), AU, GOLD),
    ...[-1, 0, 1].map((i) =>
      part(
        new THREE.ConeGeometry(0.12, 0.26, 3)
          .rotateX(Math.PI)
          .scale(1, 1, 0.2)
          .translate(i * 0.25, -1.84, 0),
        col,
        CLOTH,
      ),
    ),
  ]);
  hang(flag, 0, 0.9);
  k.add(
    merge([
      part(cyl(0.05, 0.07, h, 7, [0, h / 2, -0.1]), DARK, PLANK),
      part(cyl(0.18, 0.24, 0.2, 8, [0, 0.1, -0.1]), '#6a6a74', STONE),
      part(box(0.94, 0.07, 0.07, [0, h - 0.25, -0.02]), DARK, PLANK),
      part(new THREE.ConeGeometry(0.08, 0.26, 6).translate(0, h + 0.12, -0.1), AU, GOLD),
      flag.translate(0, h - 0.3, 0.04),
    ]),
    x,
    z,
    { ry },
  );
  k.block(x, z, 0.2);
}
/** Lanterns on a sagging line between two points in the air. */
export function lights(
  k: Kit,
  a: [number, number, number],
  b: [number, number, number],
  sag = 0.8,
  cols = ['#ffc46a', '#ffab4a', '#ffd98a'],
) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.max(3, Math.round(l / 0.85)),
    ya = heightAt(a[0], a[2]) + a[1],
    yb = heightAt(b[0], b[2]) + b[1],
    pt = (t: number) => V(a[0] + (b[0] - a[0]) * t, ya + (yb - ya) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t);
  for (let i = 0; i < n * 2; i++)
    k.raw(k.limb(pt(i / n / 2), pt((i + 1) / n / 2), 0.014, 0.014, '#2a2420', {}), pt(i / n / 2).x, pt(i / n / 2).z);
  for (let i = 1; i < n; i++) {
    const p = pt(i / n),
      c = cols[i % cols.length];
    k.raw(
      merge([
        part(ball(0.1, [p.x, p.y - 0.16, p.z], [1, 1.25, 1], 9, 7), c, { pat: PAT.LAMP, emis: 1.9, wind: 0.25 }),
        part(cyl(0.05, 0.06, 0.05, 6, [p.x, p.y - 0.02, p.z]), '#2b2e36', { wind: 0.25 }),
      ]),
      p.x,
      p.z,
    );
  }
  const m = pt(0.5);
  k.lamps.push({ pos: m, r: 4.2, col: V(1.3, 0.75, 0.32), flick: 0.03 });
}
export function pole(k: Kit, x: number, z: number, h = 3.2) {
  k.add(
    merge([
      part(cyl(0.05, 0.075, h, 9, [0, h / 2, 0]), DARK, PLANK),
      part(
        lathe(
          [
            [0.2, 0],
            [0.2, 0.12],
            [0.15, 0.16],
            [0.13, 0.32],
            [0.09, 0.36],
          ],
          10,
        ),
        '#8a868e',
        STONE,
      ),
      part(
        torus(0.075, 0.02, [0, 0, 0], 10)
          .rotateX(1.57)
          .translate(0, h * 0.55, 0),
        '#3a3e48',
        IRON,
      ),
      part(
        lathe(
          [
            [0, 0.24],
            [0.05, 0.16],
            [0.085, 0.08],
            [0.05, 0.02],
            [0.09, 0],
          ],
          10,
        ).translate(0, h - 0.02, 0),
        AU,
        GOLD,
      ),
    ]),
    x,
    z,
  );
  k.block(x, z, 0.15);
}
/** Street lamp with two lanterns, for the avenue and the square. */
export function grandLamp(k: Kit, x: number, z: number, ry = 0.785) {
  const I = '#2b2e36',
    g: G[] = [
      part(
        lathe(
          [
            [0.36, 0],
            [0.36, 0.1],
            [0.29, 0.13],
            [0.26, 0.3],
            [0.17, 0.35],
          ],
          10,
        ),
        '#8f8b93',
        STONE,
      ),
      part(
        lathe(
          [
            [0.15, 0.33],
            [0.15, 0.42],
            [0.09, 0.5],
            [0.075, 0.9],
            [0.11, 0.95],
            [0.06, 1.02],
            [0.05, 2.5],
            [0.085, 2.56],
            [0.05, 2.62],
            [0.04, 3.0],
          ],
          10,
        ),
        I,
        IRON,
      ),
      part(torus(0.1, 0.024, [0, 0, 0], 12).rotateX(1.57).translate(0, 0.96, 0), AU, GOLD),
      part(
        lathe(
          [
            [0, 0.34],
            [0.03, 0.22],
            [0.08, 0.12],
            [0.03, 0.03],
            [0.07, 0],
          ],
          9,
        ).translate(0, 2.98, 0),
        AU,
        GOLD,
      ),
    ];
  for (const s of [-1, 1])
    g.push(
      // the arm swings up and over, with a scroll underneath
      part(new THREE.TorusGeometry(0.3, 0.022, 5, 12, Math.PI).translate(s * 0.3, 2.62, 0), I, IRON),
      part(new THREE.TorusGeometry(0.11, 0.015, 4, 12, 5).translate(s * 0.17, 2.62, 0), I, IRON),
      lantern(1.45).translate(s * 0.6, 2.6, 0),
    );
  k.add(merge(g), x, z, { ry });
  k.block(x, z, 0.3);
  k.lamp(x, 2.4, z, 6.8, [2.4, 1.5, 0.62], 0.05);
}
/** Smaller lamp on a curled post, for lanes and gardens. */
export function lamp(k: Kit, x: number, z: number, ry = 0.6) {
  const I = '#2b2e36';
  k.add(
    merge([
      part(
        lathe(
          [
            [0.22, 0],
            [0.22, 0.08],
            [0.14, 0.14],
            [0.1, 0.32],
            [0.055, 0.4],
            [0.045, 2.1],
          ],
          9,
        ),
        I,
        IRON,
      ),
      part(new THREE.TorusGeometry(0.24, 0.024, 5, 12, Math.PI).translate(0.24, 2.1, 0), I, IRON),
      part(ball(0.05, [0, 1.3, 0]), AU, GOLD),
      lantern(1.35).translate(0.48, 2.08, 0),
    ]),
    x,
    z,
    { ry },
  );
  k.block(x, z, 0.16);
  k.lamp(x + 0.4, 1.9, z - 0.26, 6, [2.4, 1.5, 0.6], 0.06);
}
/** Clipped tree with a dense round crown, in a stone ring. */
export function cityTree(k: Kit, x: number, z: number, h: number, cols: string[], r = 1.1) {
  const { g, top } = k.trunk(h, 0.15, 0.35, '#6a4c34'),
    y = heightAt(x, z);
  k.add(g, x, z);
  k.add(
    merge([
      ...Array.from({ length: 10 }, (_, i) =>
        part(
          box(0.46, 0.36, 0.2)
            .translate(0, 0.17, 0.74)
            .rotateY(i * 0.6283),
          k.pick(['#8d8990', '#7f7b84', '#98939a']),
          STONE,
        ),
      ),
      part(new THREE.CircleGeometry(0.68, 14).rotateX(-1.57).translate(0, 0.3, 0), '#33241a', HIDE),
    ]),
    x,
    z,
  );
  const q = k.mobile ? 0.7 : 1,
    c = V(x + top.x, y + h + r * 0.35, z + top.z);
  k.leaves.blob(c, r, (150 * q) | 0, 0.52, cols[0], 0.92);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + k.R();
    k.leaves.blob(
      c.clone().add(V(Math.cos(a) * r * 0.62, (k.R() - 0.35) * r * 0.7, Math.sin(a) * r * 0.62)),
      r * 0.62,
      (62 * q) | 0,
      0.46,
      k.pick(cols),
      0.9,
    );
  }
  for (let i = 0; i < 7; i++)
    k.leaves.blob(
      V(x + Math.cos(i * 0.9) * 0.45, y + 0.4, z + Math.sin(i * 0.9) * 0.45),
      0.15,
      6,
      0.15,
      k.pick(['#e8a0c0', '#f0e0a0', '#4a8a2e']),
    );
  k.block(x, z, 0.86);
}
export type Ware = 'fruit' | 'bread' | 'fish' | 'cheese' | 'flowers';
export function stall(fr: Frame, lx: number, lz: number, cloth: string, ware: Ware) {
  const k = fr.k,
    g: G[] = [
      part(box(2.36, 0.1, 1.06, [0, 0.82, 0]), '#a87c4c', PLANK),
      part(box(2.16, 0.7, 0.07, [0, 0.4, 0.42]), '#6b4a2a', PLANK),
      // a stepped shelf shows the goods to the street
      part(box(2.1, 0.07, 0.42, [0, 1.0, -0.2], [0.35, 0, 0]), WOOD, PLANK),
      part(box(2.1, 0.09, 0.05, [0, 0.95, 0.02]), DARK, PLANK),
    ];
  // cloth hung over the front, falling in folds
  {
    const n = detail.fine ? 44 : 20,
      sheet = new THREE.PlaneGeometry(2.3, 0.46, n, 3),
      p = sheet.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        t = 0.5 - p.getY(i) / 0.46;
      p.setZ(i, Math.sin(u * 17) * 0.028 * t + t * 0.03);
      p.setY(i, p.getY(i) - (Math.abs(Math.sin(u * 4.1)) * 0.07 - 0.035) * t);
    }
    sheet.computeVertexNormals();
    g.push(part(sheet.translate(0, 0.64, 0.545), cloth, CLOTH));
  }
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      const h = b > 0 ? 2.12 : 2.2;
      g.push(
        part(cyl(0.045, 0.055, h, 8, [a * 1.12, h / 2, b * 0.5]), DARK, PLANK),
        part(cyl(0.085, 0.1, 0.12, 8, [a * 1.12, 0.06, b * 0.5]), '#8a868e', STONE),
      );
    }
    g.push(part(ball(0.06, [a * 1.2, 2.66, -0.1]), AU, GOLD));
  }
  // peaked roof: the front falls towards the buyer, the back is short
  g.push(
    canopy(2.5, 2.64, -0.1, 2.12, 0.86, [cloth, '#efe4cc'], 0.07),
    canopy(2.5, 2.64, -0.1, 2.24, -0.72, [cloth, '#efe4cc'], 0.05),
    part(cyl(0.035, 0.035, 2.5, 6).rotateZ(1.571).translate(0, 2.65, -0.1), DARK, PLANK),
    lantern(1.05).translate(0.92, 2.02, 0.66),
  );
  const tray = (x: number, c: string) => g.push(part(box(0.6, 0.1, 0.42, [x, 0.92, 0.2]), c, PLANK));
  const heap = (x: number, z: number, y: number, r: number, n: number, c: string) => {
    for (let i = 0; i < n; i++)
      g.push(
        part(
          ball(r, [x + ((i % 4) - 1.5) * r * 1.9, y + (i > 7 ? r * 1.1 : 0), z + (Math.floor(i / 4) % 2) * r * 1.8 - r], [1, 1, 1], 7, 5),
          c,
        ),
      );
  };
  if (ware === 'fruit') {
    ['#d8402f', '#e8a030', '#8ab83a'].forEach((c, i) => (tray(-0.7 + i * 0.7, DARK), heap(-0.7 + i * 0.7, 0.2, 1.02, 0.075, 12, c)));
    ['#7a3a8a', '#e87a2a', '#c8d04a'].forEach((c, i) => heap(-0.7 + i * 0.7, -0.2, 1.12, 0.07, 8, c));
  } else if (ware === 'bread') {
    for (let i = 0; i < 6; i++)
      g.push(part(ball(0.13, [-0.85 + i * 0.34, 0.95, 0.24], [1.15, 0.7, 1.4]), i % 2 ? '#c8863a' : '#a8642a', HIDE));
    for (let i = 0; i < 7; i++)
      g.push(
        part(
          cyl(0.05, 0.05, 0.42, 7, [0, 0, 0])
            .rotateX(1.2)
            .translate(-0.86 + i * 0.29, 1.12, -0.18),
          '#d89a4a',
          HIDE,
        ),
      );
  } else if (ware === 'fish') {
    for (let i = 0; i < 7; i++) {
      const x = -0.85 + i * 0.28,
        c = ['#8fb0c0', '#c88a7a', '#7a98b8'][i % 3];
      g.push(
        part(ball(0.07, [x, 0.94, 0.18], [1, 0.8, 2.6]), c, { metal: 0.6 }),
        part(new THREE.ConeGeometry(0.08, 0.13, 3).rotateX(1.57).translate(x, 0.94, -0.03), c, { metal: 0.5 }),
      );
    }
    g.push(part(box(2.0, 0.05, 0.5, [0, 0.88, 0.2]), '#7f9aa8', {}));
    for (let i = 0; i < 4; i++) g.push(part(ball(0.06, [-0.6 + i * 0.4, 1.5, -0.45], [1, 2.6, 0.6]), '#b8785a', { metal: 0.4 }));
    g.push(part(box(2.1, 0.03, 0.03, [0, 1.68, -0.45]), DARK));
  } else if (ware === 'cheese') {
    for (let i = 0; i < 4; i++)
      g.push(
        part(cyl(0.19, 0.19, 0.15, 14, [-0.78 + i * 0.52, 0.95, 0.2]), i % 2 ? '#e8b840' : '#d8d0a0'),
        part(cyl(0.15, 0.15, 0.12, 14, [-0.6 + i * 0.44, 1.12, -0.16]), i % 2 ? '#c8542a' : '#e8c860'),
      );
  } else {
    ['#d84a7a', '#e8c040', '#8a5ad0', '#f0e8e0', '#e87a3a'].forEach((c, i) => {
      const x = -0.84 + i * 0.42;
      g.push(part(cyl(0.13, 0.1, 0.24, 8, [x, 0.98, 0.2]), '#6a7a8a', { metal: 0.5 }));
      for (let j = 0; j < 7; j++)
        g.push(
          part(ball(0.06, [x + Math.cos(j) * 0.11, 1.24 + (j % 3) * 0.06, 0.2 + Math.sin(j) * 0.11]), c),
          part(ball(0.05, [x + Math.cos(j + 0.5) * 0.12, 1.16, 0.2 + Math.sin(j + 0.5) * 0.12]), '#4a8a2e'),
        );
    });
  }
  fr.add(g, lx, lz);
  fr.wall(lx, lz, 1.2, 0.6);
  void k;
  fr.lamp(lx + 0.6, 1.7, lz + 0.7, 4, [1.9, 1.15, 0.5]);
}
export function table(k: Kit, x: number, z: number, food = true) {
  const g: G[] = [
    part(cyl(0.66, 0.66, 0.08, 14, [0, 0.72, 0]), WOOD, PLANK),
    part(cyl(0.08, 0.12, 0.72, 8, [0, 0.36, 0]), '#4a3020', PLANK),
    part(cyl(0.34, 0.38, 0.07, 8, [0, 0.03, 0]), '#4a3020', PLANK),
    part(cyl(0.05, 0.055, 0.1, 7, [0, 0.8, 0]), '#d9cda8'),
    part(new THREE.ConeGeometry(0.03, 0.12, 5).translate(0, 0.91, 0), '#ffb347', { emis: 3 }),
  ];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571,
      c = Math.cos(a),
      s = Math.sin(a);
    g.push(
      part(cyl(0.21, 0.18, 0.06, 9, [c * 1.0, 0.44, s * 1.0]), '#7a5230', PLANK),
      part(cyl(0.05, 0.12, 0.42, 6, [c * 1.0, 0.21, s * 1.0]), '#4a3020', PLANK),
    );
    if (food)
      g.push(
        part(cyl(0.07, 0.06, 0.15, 8, [c * 0.45 - s * 0.12, 0.83, s * 0.45 + c * 0.12]), '#b07a3a', PLANK),
        part(cyl(0.13, 0.1, 0.03, 10, [c * 0.4 + s * 0.14, 0.78, s * 0.4 - c * 0.14]), '#b8b0a8', { metal: 0.4 }),
        part(ball(0.07, [c * 0.4 + s * 0.14, 0.82, s * 0.4 - c * 0.14], [1, 0.7, 1]), ['#a8642a', '#c84a3a', '#d8a040', '#8a5a3a'][i]),
      );
  }
  k.add(merge(g), x, z);
  k.block(x, z, 0.7);
  k.lamp(x, 1.1, z, 2.8, [1.5, 0.8, 0.3], 0.14);
}
export function hay(k: Kit, x: number, z: number, s = 1, round = true) {
  k.add(
    round
      ? merge([
          part(cyl(0.45, 0.45, 0.75, 14, [0, 0, 0]).rotateZ(1.57).translate(0, 0.44, 0), '#c8a040', HIDE),
          ...[-0.2, 0.2].map((q) => part(torus(0.455, 0.02, [0, 0, 0], 16).rotateY(1.57).translate(q, 0.44, 0), '#7a5a2a')),
        ])
      : part(box(0.9, 0.5, 0.5, [0, 0.25, 0]), '#c8a040', HIDE),
    x,
    z,
    { s, ry: k.R() * 6 },
  );
  k.block(x, z, 0.5 * s);
}
export function rug(fr: Frame, lx: number, lz: number, w: number, d: number, a: string, b: string) {
  const g: G[] = [
    part(box(w, 0.03, d, [0, 0.03, 0]), a, CLOTH),
    part(box(w - 0.24, 0.035, d - 0.24, [0, 0.033, 0]), b, CLOTH),
    part(box(w - 0.44, 0.04, d - 0.44, [0, 0.036, 0]), a, CLOTH),
  ];
  for (let i = -1; i < 2; i++) g.push(part(cyl(0.2, 0.2, 0.045, 4, [i * w * 0.27, 0.038, 0]), b, CLOTH));
  fr.add(g, lx, lz, { y: 0.02 });
}
export function sign(k: Kit, x: number, z: number, arms: [number, string][]) {
  const g: G[] = [part(cyl(0.06, 0.09, 2.6, 7, [0, 1.3, 0]), DARK, PLANK), part(cyl(0.2, 0.26, 0.2, 8, [0, 0.1, 0]), '#6a6a74', STONE)];
  arms.forEach(([a, c], i) =>
    g.push(
      part(
        merge([
          part(box(0.8, 0.22, 0.05, [0.45, 0, 0]), c, PLANK),
          part(new THREE.ConeGeometry(0.16, 0.18, 3).rotateZ(-1.57).scale(1, 1, 0.2).translate(0.92, 0, 0), c, PLANK),
        ])
          .rotateY(a)
          .translate(0, 2.35 - i * 0.29, 0),
        c,
        PLANK,
      ),
    ),
  );
  k.add(merge(g), x, z);
  k.block(x, z, 0.2);
}
/** Stone parapet with planters, following a circle. */
export function parapet(k: Kit, r: number, a0: number, a1: number) {
  const n = Math.max(1, Math.round(((a1 - a0) * r) / 1.5));
  for (let i = 0; i < n; i++) {
    const a = a0 + ((i + 0.5) / n) * (a1 - a0),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      l = ((a1 - a0) * r) / n,
      g: G[] = [
        part(box(l + 0.05, 0.6, 0.36, [0, 0.25, 0]), '#74717c', BRICK),
        part(box(l + 0.08, 0.1, 0.48, [0, 0.58, 0]), '#8d8a94', STONE),
      ];
    if (i % 3 === 0)
      g.push(
        part(box(0.5, 0.95, 0.5, [-l / 2, 0.4, 0]), '#7d7a86', BRICK),
        part(box(0.6, 0.12, 0.6, [-l / 2, 0.9, 0]), '#8d8a94', STONE),
        part(ball(0.2, [-l / 2, 1.12, 0]), '#8d8a94', STONE),
      );
    k.add(merge(g), x, z, { ry: Math.PI / 2 - a });
  }
}
export function fountain(k: Kit) {
  const S = STONE,
    c = '#86817c',
    l = '#958f88',
    dk = '#726e74',
    n = detail.fine ? 40 : 24,
    R = (p: [number, number][], m = n) => lathe(p, m),
    g: G[] = [
      // two round steps
      part(
        R([
          [3.62, 0],
          [3.62, 0.12],
          [3.56, 0.16],
          [3.2, 0.16],
        ]),
        dk,
        S,
      ),
      part(
        R([
          [3.24, 0.14],
          [3.24, 0.28],
          [3.18, 0.32],
          [2.7, 0.32],
        ]),
        c,
        S,
      ),
      // the basin, with a moulded rim
      part(
        R([
          [2.74, 0.3],
          [2.84, 0.36],
          [2.7, 0.46],
          [2.66, 0.72],
          [2.84, 0.82],
          [2.9, 0.9],
          [2.84, 0.98],
          [2.52, 0.98],
          [2.46, 0.92],
          [2.46, 0.4],
        ]),
        l,
        S,
      ),
      part(new THREE.CircleGeometry(2.48, n).rotateX(-Math.PI / 2).translate(0, 0.7, 0), '#1f6678', { pat: PAT.POOL }),
      // foot and bowl
      part(
        R(
          [
            [0.98, 0.5],
            [0.98, 0.74],
            [0.7, 0.84],
            [0.5, 1.1],
            [0.52, 1.2],
            [0.8, 1.32],
            [1.24, 1.5],
            [1.38, 1.62],
            [1.38, 1.7],
            [1.28, 1.7],
            [1.2, 1.62],
          ],
          28,
        ),
        c,
        S,
      ),
      part(new THREE.CircleGeometry(1.26, 28).rotateX(-Math.PI / 2).translate(0, 1.64, 0), '#287486', { pat: PAT.POOL }),
      part(
        R(
          [
            [0.5, 1.6],
            [0.5, 1.82],
            [0.36, 1.9],
            [0.32, 2.12],
            [0.44, 2.2],
            [0.46, 2.3],
            [0.3, 2.32],
          ],
          16,
        ),
        l,
        S,
      ),
    ];
  // gadroons under the bowl and panels round the basin
  if (detail.fine) {
    for (let i = 0; i < 18; i++) {
      const a = i * 0.349;
      g.push(part(ball(0.13, [0, 0, 0], [0.72, 0.6, 1.7], 7, 5).rotateX(-0.62).translate(0, 1.36, 0.92).rotateY(a), l, S));
    }
    for (let i = 0; i < 20; i++)
      g.push(
        part(
          box(0.5, 0.2, 0.06)
            .translate(0, 0.6, 2.7)
            .rotateY(i * 0.31416 + 0.157),
          c,
          S,
        ),
      );
  }
  // the lamplighter, in stone, holding the town's last light
  const st = '#7c7a88';
  g.push(
    part(
      R(
        [
          [0.36, 2.3],
          [0.38, 2.36],
          [0.27, 2.75],
          [0.2, 3.05],
          [0.23, 3.28],
          [0.2, 3.4],
          [0.09, 3.46],
        ],
        14,
      ),
      st,
      S,
    ),
    ...Array.from({ length: 9 }, (_, i) =>
      part(
        cyl(0.022, 0.05, 0.72, 5, [0, 2.68, 0.3])
          .rotateX(-0.04)
          .rotateY(i * 0.6981),
        st,
        S,
      ),
    ),
    // cloak over the shoulders
    part(
      lathe(
        [
          [0.11, 3.44],
          [0.26, 3.3],
          [0.31, 2.95],
          [0.4, 2.42],
        ],
        12,
        Math.PI * 0.62,
        Math.PI * 0.95,
      ),
      '#6a6878',
      S,
    ),
    part(ball(0.155, [0, 3.58, 0.03], [0.95, 1.08, 1], 12, 9), st, S),
    part(new THREE.ConeGeometry(0.035, 0.07, 5).rotateX(1.5).translate(0, 3.57, 0.19), st, S),
    part(ball(0.07, [0, 3.49, 0.13], [1, 1.3, 0.7]), '#6a6878', S),
    part(new THREE.SphereGeometry(0.19, 12, 8, 0, 6.3, 0, 1.75).rotateX(-0.5).translate(0, 3.61, -0.01), '#6a6878', S),
    part(new THREE.ConeGeometry(0.1, 0.24, 8).rotateX(-0.9).translate(0, 3.74, -0.16), '#6a6878', S),
    part(cyl(0.055, 0.075, 0.42, 7, [0, 0, 0]).rotateZ(-0.75).translate(0.33, 3.46, 0.06), st, S),
    part(cyl(0.045, 0.055, 0.34, 7, [0, 0, 0]).translate(0.5, 3.74, 0.08), st, S),
    part(ball(0.06, [0.5, 3.93, 0.08]), st, S),
    part(cyl(0.05, 0.07, 0.44, 7, [0, 0, 0]).rotateX(1.0).translate(-0.22, 3.16, 0.2), st, S),
    part(ball(0.058, [-0.22, 3.05, 0.4]), st, S),
    part(cyl(0.016, 0.016, 0.16, 5, [0.5, 4.02, 0.08]), AU, GOLD),
    part(torus(0.2, 0.022, [0.5, 4.26, 0.08], 20), AU, GOLD),
    lantern(1.7, '#ffd98a').translate(0.5, 4.62, 0.08),
  );
  // eight posts: flames and flowers in turn
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.39,
      x = Math.cos(a) * 2.8,
      z = Math.sin(a) * 2.8,
      at = (q: G) => q.rotateY(-a).translate(x, 0, z);
    g.push(
      part(at(box(0.46, 0.78, 0.46, [0, 0.62, 0])), l, S),
      part(at(box(0.56, 0.1, 0.56, [0, 1.05, 0])), c, S),
      part(at(box(0.05, 0.4, 0.26, [0.23, 0.62, 0])), dk, S),
    );
    if (i % 2)
      g.push(
        part(
          lathe(
            [
              [0.06, 1.1],
              [0.09, 1.14],
              [0.05, 1.2],
              [0.15, 1.3],
              [0.16, 1.36],
            ],
            10,
          ).translate(x, 0, z),
          '#2b2e36',
          IRON,
        ),
        part(ball(0.135, [x, 1.44, z], [1, 1.1, 1], 11, 8), '#ffc46a', { pat: PAT.LAMP, emis: 2.0 }),
      );
    else
      g.push(
        part(
          lathe(
            [
              [0.1, 1.1],
              [0.16, 1.16],
              [0.2, 1.3],
              [0.23, 1.31],
              [0.23, 1.36],
              [0.17, 1.36],
            ],
            12,
          ).translate(x, 0, z),
          '#b0654a',
        ),
      );
  }
  // spouts: small gold fish heads
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571;
    g.push(
      part(ball(0.11, [0, 0, 0], [1.4, 0.95, 0.9], 9, 7).translate(0.72, 1.0, 0).rotateY(-a), AU, GOLD),
      part(new THREE.TorusGeometry(0.05, 0.02, 5, 9).rotateY(1.571).translate(0.86, 0.99, 0).rotateY(-a), AU, GOLD),
    );
  }
  k.add(merge(g), 0, 0);
  for (let i = 0; i < 8; i += 2) {
    const a = i * 0.785 + 0.39,
      p = V(Math.cos(a) * 2.8, heightAt(0, 0) + 1.5, Math.sin(a) * 2.8);
    k.leaves.blob(p, 0.23, 12, 0.2, '#4a8a2e');
    k.leaves.blob(p.clone().setY(p.y + 0.08), 0.23, 18, 0.13, k.pick(['#e0607a', '#f0c050', '#d8d0ff']));
  }
  k.block(0, 0, 3.05);
  k.lamp(0.5, 4.0, 0.1, 8.5, [1.9, 1.2, 0.5], 0.05);
}
/** Half-timbered goods wagon with a cloth roof, a counter and lanterns. */
export function wagon(fr: Frame) {
  const g: G[] = [
    part(box(3.0, 0.14, 1.5, [0, 0.78, 0]), '#6b4a2a', PLANK),
    part(box(3.0, 0.7, 0.08, [0, 1.15, -0.72]), '#3a5a6a', PLANK),
    part(box(3.0, 0.5, 0.08, [0, 1.05, 0.72]), '#3a5a6a', PLANK),
    part(box(3.2, 0.08, 0.5, [0, 1.32, 0.92]), WOOD, PLANK),
    part(box(3.1, 0.1, 0.1, [0, 0.86, 0.78]), AU, GOLD),
    part(box(0.12, 0.1, 1.2, [2.0, 0.6, 0]), DARK, PLANK),
  ];
  for (const s of [-1, 1]) {
    g.push(part(box(0.08, 0.7, 1.5, [s * 1.48, 1.15, 0]), '#3a5a6a', PLANK));
    for (const x of [-0.95, 0.95]) {
      const w: G[] = [
        part(torus(0.5, 0.07, [0, 0, 0], 18), DARK, PLANK),
        part(cyl(0.12, 0.12, 0.16, 8, [0, 0, 0]).rotateX(1.57), AU, GOLD),
      ];
      for (let i = 0; i < 4; i++) w.push(part(box(0.95, 0.06, 0.05, [0, 0, 0], [0, 0, i * 0.785]), WOOD, PLANK));
      g.push(merge(w).translate(x, 0.52, s * 0.86));
    }
    for (const x of [-1.42, 1.42]) g.push(part(box(0.08, 1.35, 0.08, [x, 1.95, s * 0.7]), DARK, PLANK));
    g.push(part(box(2, 0.07, 0.07, [2.3, 0.62, s * 0.36]), DARK, PLANK));
  }
  // tilt of striped cloth over hoops, hemmed in gold
  {
    const cols = ['#8a3a5a', '#c8586e', '#8a3a5a', '#d8a050'],
      m = detail.fine ? 14 : 8,
      arc = (a: number, r: number): [number, number] => [2.12 + Math.cos(a) * 0.86 * r, Math.sin(a) * 1.08 * r];
    for (let i = 0; i < 8; i++) {
      const strip = new THREE.PlaneGeometry(0.42, 1, 2, m),
        p = strip.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const a = p.getY(j) * 2.9,
          sag = 1 - Math.abs(p.getX(j)) * 0.0 + (Math.abs(p.getX(j)) > 0.1 ? 0.018 : -0.006),
          [y, z] = arc(a, sag);
        p.setXYZ(j, -1.47 + i * 0.42 + p.getX(j), y, z);
      }
      strip.computeVertexNormals();
      g.push(part(strip, cols[i % 4], CLOTH));
    }
    for (const x of [-1.68, 0, 1.68])
      for (let j = 0; j < 9; j++) {
        const a = -1.45 + (j + 0.5) * (2.9 / 9),
          [y, z] = arc(a, x ? 1.015 : 0.98);
        g.push(part(box(0.05, 0.04, 0.33, [0, 0, 0], [a, 0, 0]).translate(x, y, z), x ? AU : DARK, x ? GOLD : PLANK));
      }
  }
  // wares on the counter and hanging from the roof
  const at = (x: number) => [x, 1.38, 0.92] as const;
  g.push(part(box(0.5, 0.26, 0.32, [-1.2, 1.5, 0.92]), '#7a4a2a', PLANK), part(box(0.52, 0.06, 0.34, [-1.2, 1.6, 0.92]), AU, GOLD));
  g.push(
    part(ball(0.15, [at(-0.6)[0], 1.52, 0.92]), '#9a6aff', { emis: 1.0 }),
    part(cyl(0.08, 0.12, 0.08, 8, [-0.6, 1.38, 0.92]), AU, GOLD),
  );
  g.push(part(ball(0.16, [-0.05, 1.5, 0.92], [1, 1.1, 1]), '#c9d6e6', GOLD), part(box(0.24, 0.04, 0.12, [-0.05, 1.48, 1.03]), '#14161c'));
  g.push(part(cyl(0.12, 0.08, 0.3, 9, [0.5, 1.5, 0.92]), '#3a8a9a', { metal: 0.5 }), part(torus(0.09, 0.02, [0.63, 1.52, 0.92]), AU, GOLD));
  g.push(part(box(0.3, 0.09, 0.24, [1.05, 1.4, 0.92]), '#a83a3a'), part(box(0.27, 0.08, 0.22, [1.08, 1.49, 0.92], [0, 0.3, 0]), '#3a6a4a'));
  for (const [x, c] of [
    [-1.3, '#ffc46a'],
    [1.3, '#ffc46a'],
  ] as const)
    g.push(lantern(1.1, c).translate(x, 2.36, 0.98));
  for (let i = 0; i < 5; i++) g.push(part(box(0.05, 0.42, 0.02, [-0.8 + i * 0.4, 2.12, 0.98]), i % 2 ? '#c9d6e6' : AU, GOLD));
  fr.add(g);
  fr.wall(0, 0.1, 1.65, 1.0);
  fr.lamp(0, 1.9, 1.5, 5.5, [2.4, 1.4, 0.7], 0.06);
}
export function boat(k: Kit, x: number, z: number, ry: number) {
  const s = new THREE.Shape();
  s.moveTo(-1.1, 0);
  s.quadraticCurveTo(-0.6, 0.5, 0.3, 0.44);
  s.quadraticCurveTo(0.9, 0.36, 1.3, 0);
  s.quadraticCurveTo(0.9, -0.36, 0.3, -0.44);
  s.quadraticCurveTo(-0.6, -0.5, -1.1, 0);
  const e = (d: number) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).rotateX(-Math.PI / 2);
  k.add(
    merge([
      part(e(0.36), '#7a4a2a', PLANK),
      part(e(0.05).scale(1.06, 1, 1.1).translate(0, 0.34, 0), '#a83a3a', PLANK),
      part(e(0.05).scale(0.82, 1, 0.76).translate(0.02, 0.36, 0), '#3a2618', PLANK),
      part(box(0.2, 0.06, 0.74, [-0.3, 0.42, 0]), WOOD, PLANK),
      part(box(0.2, 0.06, 0.7, [0.5, 0.42, 0]), WOOD, PLANK),
      part(box(1.7, 0.05, 0.05, [0.1, 0.48, 0.2], [0, 0.2, 0]), WOOD, PLANK),
      part(cyl(0.03, 0.03, 0.8, 6, [1.05, 0.7, 0]), DARK),
      lantern(0.95).translate(1.05, 1.4, 0),
    ]),
    x,
    z,
    { ry, y: -heightAt(x, z) - 0.2 },
  );
  k.lamps.push({ pos: V(x, 1, z), r: 3.6, col: V(1.8, 1.05, 0.42), flick: 0.08 });
}
export function pier(fr: Frame, len: number) {
  const g: G[] = [];
  for (let i = 0; i < Math.round(len / 0.24); i++)
    g.push(part(box(1.3 + (i % 3) * 0.05, 0.08, 0.21, [0, 0, i * 0.24]), i % 4 ? WOOD : '#7a5230', PLANK));
  for (let i = 0; i <= 2; i++)
    for (const s of [-1, 1])
      g.push(
        part(cyl(0.08, 0.09, 1.1, 7, [s * 0.7, -0.05, 0.2 + (i * (len - 0.4)) / 2]), DARK, PLANK),
        part(
          torus(0.09, 0.025, [0, 0, 0], 8)
            .rotateX(1.57)
            .translate(s * 0.7, 0.36, 0.2 + (i * (len - 0.4)) / 2),
          '#c8b080',
        ),
      );
  // the deck keeps one level while the bank falls away
  const [x, z] = fr.at(0, 0);
  fr.k.raw(merge(g).rotateY(fr.ry).translate(x, 0.05, z), x, z);
}

/** What heroes bring home by the sackful, waiting to be weighed: hides, ore, slime in jars, horn and mushrooms. */
export function haul(fr: Frame) {
  const k = fr.k,
    table: G[] = [
      part(box(1.7, 0.09, 0.8, [0, 0.8, 0]), '#a87c4c', PLANK),
      ...[-1, 1].flatMap((a) => [-1, 1].map((b) => part(cyl(0.05, 0.06, 0.78, 7, [a * 0.72, 0.39, b * 0.3]), DARK, PLANK))),
      part(box(1.5, 0.06, 0.06, [0, 0.25, 0]), DARK, PLANK),
      // scales
      part(
        lathe(
          [
            [0.18, 0],
            [0.18, 0.04],
            [0.05, 0.08],
            [0.03, 0.72],
            [0.06, 0.76],
            [0, 0.84],
          ],
          12,
        ).translate(-0.3, 0.84, 0),
        AU,
        GOLD,
      ),
      part(box(0.8, 0.035, 0.035, [-0.3, 1.52, 0], [0, 0, 0.12]), AU, GOLD),
      ...[-1, 1].flatMap((e) => {
        const x = -0.3 + e * 0.38,
          y = 1.52 + e * 0.045;
        return [
          ...[0, 1, 2].map((i) =>
            part(
              cyl(0.006, 0.006, 0.36, 3, [0, 0, 0])
                .rotateX(0.3)
                .translate(0, y - 0.18, 0.055)
                .rotateY(i * 2.09)
                .translate(x, 0, 0),
              AU,
              GOLD,
            ),
          ),
          part(
            lathe(
              [
                [0, 0],
                [0.09, 0.01],
                [0.15, 0.05],
              ],
              12,
            ).translate(x, y - 0.39, 0),
            AU,
            GOLD,
          ),
        ];
      }),
      part(new THREE.OctahedronGeometry(0.07).translate(-0.68, 1.15, 0), '#6ad0ff', { emis: 0.9, flat: true }),
      ...[0, 1, 2].map((i) => part(cyl(0.035, 0.04, 0.05 + i * 0.02, 8, [0.06 + i * 0.03, 1.22, (i - 1) * 0.05]), '#8a7a5a', GOLD)),
      // jars of slime and a ledger
      ...['#7ae04a', '#ff7ac0', '#5ab0f0'].flatMap((c, i) => [
        part(
          lathe(
            [
              [0, 0],
              [0.085, 0.01],
              [0.09, 0.15],
              [0.06, 0.19],
              [0.06, 0.22],
            ],
            10,
          ).translate(0.32 + i * 0.2, 0.85, -0.16),
          c,
          { emis: 0.45 },
        ),
        part(cyl(0.065, 0.065, 0.04, 9, [0.32 + i * 0.2, 1.08, -0.16]), '#7a5230'),
      ]),
      part(box(0.34, 0.04, 0.26, [0.42, 0.87, 0.18], [0, 0.2, 0]), '#efe4cc'),
      part(box(0.02, 0.05, 0.26, [0.42, 0.875, 0.18], [0, 0.2, 0]), '#8a3a3a'),
    ];
  fr.add(table);
  fr.wall(0, 0, 0.95, 0.5);
  const ore: G[] = [];
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i) * 0.1;
    ore.push(
      part(
        new THREE.IcosahedronGeometry(0.13).translate(Math.cos(a) * r, 0.1 + (i < 4 ? 0.14 : 0), Math.sin(a) * r),
        i % 3 ? '#6a6f7c' : '#e0a040',
        i % 3 ? { flat: true, metal: 0.4 } : { flat: true, metal: 1 },
      ),
    );
  }
  fr.add(ore, 1.45, 0.45);
  fr.block(1.45, 0.45, 0.34);
  // hides over a rail
  fr.add(
    [
      ...[-0.6, 0.6].map((x) => part(cyl(0.04, 0.05, 1.15, 7, [x, 0.57, 0]), DARK, PLANK)),
      part(cyl(0.035, 0.035, 1.4, 7).rotateZ(1.571).translate(0, 1.12, 0), DARK, PLANK),
      ...['#8a5a34', '#5a4a48', '#b08a5a'].map((c, i) => {
        const h = new THREE.PlaneGeometry(0.4, 0.86, 4, 5),
          p = h.attributes.position;
        for (let j = 0; j < p.count; j++) {
          const t = 0.5 - p.getY(j) / 0.86;
          p.setX(j, p.getX(j) * (0.86 + 0.3 * Math.sin(t * 9 + i)) + (i - 1) * 0.42);
          p.setZ(j, 0.05 + Math.sin(p.getX(j) * 9) * 0.03);
        }
        h.computeVertexNormals();
        return part(h.translate(0, 0.72, 0), c, HIDE);
      }),
    ],
    -1.75,
    -0.1,
    { ry: 0.25 },
  );
  fr.block(-1.75, -0.1, 0.5);
  void k;
}
