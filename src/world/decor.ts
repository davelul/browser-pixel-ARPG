import * as THREE from 'three';
import { merge, part, PAT, roughen } from '../engine/util';
import { ball, box, BRICK, CLOTH, cyl, Frame, GOLD, hang, IRON, PLANK, STONE, torus } from './buildings';
import { V, type Kit } from './kit';
import { heightAt } from './terrain';

type G = THREE.BufferGeometry;
const HIDE = { pat: PAT.HIDE },
  WOOD = '#8a6238',
  DARK = '#5a3a20',
  AU = '#d9a441';

export function barrel(k: Kit, x: number, z: number, s = 1, fill?: string) {
  const p = [0, 0.12, 0.35, 0.58, 0.7].map((y, i) => new THREE.Vector2([0.2, 0.24, 0.27, 0.24, 0.2][i], y)),
    g = [
      part(new THREE.LatheGeometry(p, 12), '#7a5230', PLANK),
      ...[0.2, 0.5].map((y) => part(new THREE.CylinderGeometry(0.265, 0.265, 0.05, 12, 1, true).translate(0, y, 0), '#3a3e48', IRON)),
      part(new THREE.CircleGeometry(0.2, 12).rotateX(-1.57).translate(0, 0.69, 0), fill ?? '#5a3a22', fill ? {} : PLANK),
    ];
  if (fill)
    for (let i = 0; i < 8; i++)
      g.push(part(ball(0.085, [Math.cos(i * 0.9) * (i ? 0.12 : 0), 0.72, Math.sin(i * 0.9) * (i ? 0.12 : 0)]), fill));
  k.add(merge(g), x, z, { s, ry: k.R() * 6 });
  k.block(x, z, 0.28 * s);
}
export function crate(k: Kit, x: number, z: number, s = 0.6, fill?: string) {
  const g = [
    part(box(s, s, s, [0, s / 2, 0]), WOOD, PLANK),
    ...[-1, 1].map((e) => part(box(s + 0.04, 0.07, s + 0.04, [0, s / 2 + (e * s) / 2 - e * 0.03, 0]), DARK, PLANK)),
    ...[-1, 1].flatMap((e) => [-1, 1].map((f) => part(box(0.07, s, 0.07, [(e * s) / 2, s / 2, (f * s) / 2]), DARK, PLANK))),
  ];
  if (fill)
    for (let i = 0; i < 9; i++)
      g.push(part(ball(s * 0.17, [((i % 3) - 1) * s * 0.28, s + 0.02, (Math.floor(i / 3) - 1) * s * 0.28]), fill, HIDE));
  k.add(merge(g), x, z, { ry: k.R() * 0.8 });
  k.block(x, z, s * 0.6);
}
export function sack(k: Kit, x: number, z: number, s = 1, fill?: string) {
  const g = [
    part(roughen(ball(0.27, [0, 0.22, 0], [1, 0.95, 0.85], 10, 8), 0.2, 4, k.R() * 50), '#a8905e', CLOTH),
    part(cyl(0.16, 0.11, 0.13, 9, [0, 0.47, 0]), '#b89e68', CLOTH),
  ];
  if (fill) g.push(part(ball(0.13, [0, 0.52, 0], [1, 0.5, 1]), fill, HIDE));
  k.add(merge(g), x, z, { s, ry: k.R() * 6 });
  k.block(x, z, 0.24 * s);
}
export function pot(k: Kit, x: number, z: number, flower: string, s = 1) {
  const y = heightAt(x, z);
  k.add(
    merge([
      part(cyl(0.24, 0.16, 0.34, 10, [0, 0.17, 0]), '#a8603a'),
      part(torus(0.24, 0.035, [0, 0, 0], 12).rotateX(1.57).translate(0, 0.34, 0), '#b8704a'),
    ]),
    x,
    z,
    { s },
  );
  k.leaves.blob(V(x, y + 0.5 * s, z), 0.27 * s, 14, 0.27, '#4a8a2e');
  k.leaves.blob(V(x, y + 0.62 * s, z), 0.27 * s, 12, 0.17, flower);
  k.block(x, z, 0.22 * s);
}
/** Raised bed with flowers in rows. */
export function bed(fr: Frame, lx: number, lz: number, w: number, d: number, cols: string[], stone = false) {
  const k = fr.k,
    S = stone ? BRICK : PLANK,
    c = stone ? '#7d7a80' : '#6b4a2a',
    g: G[] = [part(box(w, 0.24, d, [0, 0.12, 0]), '#3a2a1e', HIDE)];
  for (const e of [-1, 1])
    g.push(part(box(w + 0.12, 0.34, 0.1, [0, 0.16, (e * d) / 2]), c, S), part(box(0.1, 0.34, d + 0.12, [(e * w) / 2, 0.16, 0]), c, S));
  fr.add(g, lx, lz);
  const nx = Math.max(1, Math.round(w / 0.42)),
    nz = Math.max(1, Math.round(d / 0.42));
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const [x, z] = fr.at(lx + ((i + 0.5) / nx - 0.5) * w * 0.94, lz + ((j + 0.5) / nz - 0.5) * d * 0.9),
        y = heightAt(x, z);
      k.leaves.blob(V(x, y + 0.36, z), 0.2, 7, 0.26, k.pick(['#3c7a2c', '#4a8a2e', '#5c9430']));
      k.leaves.blob(V(x, y + 0.5, z), 0.17, 6, 0.17, cols[(i + j * 2) % cols.length]);
    }
  fr.wall(lx, lz, w / 2 + 0.05, d / 2 + 0.05);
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
        part(ball(0.095, [p.x, p.y - 0.15, p.z], [1, 1.2, 1]), c, { pat: PAT.WINDOW, emis: 2.0, wind: 0.25 }),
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
      part(cyl(0.05, 0.08, h, 7, [0, h / 2, 0]), DARK, PLANK),
      part(cyl(0.16, 0.2, 0.24, 8, [0, 0.12, 0]), '#6a6a74', STONE),
      part(ball(0.09, [0, h, 0]), AU, GOLD),
    ]),
    x,
    z,
  );
  k.block(x, z, 0.15);
}
/** Street lamp with two lanterns, for the avenue and the square. */
export function grandLamp(k: Kit, x: number, z: number, ry = 0.785) {
  const I = IRON,
    g: G[] = [
      part(cyl(0.3, 0.36, 0.22, 8, [0, 0.1, 0]), '#6a6a74', STONE),
      part(cyl(0.05, 0.1, 2.9, 8, [0, 1.6, 0]), '#2b2e36', I),
      part(torus(0.11, 0.035, [0, 0, 0]).rotateX(1.57).translate(0, 0.95, 0), AU, GOLD),
      part(box(1.3, 0.05, 0.05, [0, 2.78, 0]), '#2b2e36', I),
      part(new THREE.OctahedronGeometry(0.12).scale(1, 1.7, 1).translate(0, 3.18, 0), AU, GOLD),
    ];
  for (const s of [-1, 1])
    g.push(
      part(torus(0.17, 0.025, [s * 0.24, 2.62, 0], 12), '#2b2e36', I),
      part(box(0.22, 0.32, 0.22, [s * 0.58, 2.5, 0]), '#ffc46a', { pat: PAT.WINDOW, emis: 2.4 }),
      part(new THREE.ConeGeometry(0.22, 0.16, 4).rotateY(0.785).translate(s * 0.58, 2.73, 0), '#2b2e36', I),
      part(box(0.26, 0.04, 0.26, [s * 0.58, 2.33, 0]), '#2b2e36', I),
    );
  k.add(merge(g), x, z, { ry });
  k.block(x, z, 0.3);
  k.lamp(x, 2.4, z, 6.8, [2.4, 1.5, 0.62], 0.05);
}
export type Ware = 'fruit' | 'bread' | 'fish' | 'cheese' | 'flowers';
export function stall(fr: Frame, lx: number, lz: number, cloth: string, ware: Ware) {
  const k = fr.k,
    g: G[] = [
      part(box(2.3, 0.1, 1.0, [0, 0.82, 0]), WOOD, PLANK),
      part(box(2.2, 0.76, 0.08, [0, 0.4, 0.44]), '#6b4a2a', PLANK),
      part(box(2.34, 0.3, 0.04, [0, 0.74, 0.52]), cloth, CLOTH),
      // a stepped shelf shows the goods to the street
      part(box(2.1, 0.06, 0.42, [0, 1.0, -0.2], [0.35, 0, 0]), WOOD, PLANK),
    ];
  for (let i = 0; i < 8; i++)
    g.push(
      part(
        new THREE.ConeGeometry(0.15, 0.14, 3)
          .rotateX(Math.PI)
          .scale(1, 1, 0.2)
          .translate(-1.02 + i * 0.292, 0.54, 0.52),
        i % 2 ? '#e8dcc0' : cloth,
        CLOTH,
      ),
    );
  for (const a of [-1, 1])
    for (const b of [-1, 1]) g.push(part(box(0.09, b > 0 ? 2.05 : 2.5, 0.09, [a * 1.1, b > 0 ? 1.02 : 1.25, b * 0.5]), DARK, PLANK));
  for (let i = 0; i < 9; i++) {
    const c = i % 2 ? '#e8dcc0' : cloth,
      x = -1.16 + i * 0.29;
    g.push(part(box(0.29, 0.05, 1.5, [x, 2.3, 0.08], [0.32, 0, 0]), c, CLOTH));
    g.push(part(cyl(0.145, 0.145, 0.04, 8, [0, 0, 0]).rotateX(1.57).translate(x, 2.05, 0.8), c, CLOTH));
  }
  g.push(
    part(box(0.18, 0.24, 0.18, [0.95, 1.84, 0.62]), '#ffc46a', { pat: PAT.WINDOW, emis: 2.4 }),
    part(box(0.22, 0.05, 0.22, [0.95, 1.98, 0.62]), '#2b2e36', IRON),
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
    c = '#8a8680',
    l = '#a09a90',
    g: G[] = [
      part(cyl(3.5, 3.65, 0.16, 8, [0, 0.06, 0]).rotateY(0.39), '#77747c', S),
      part(new THREE.CylinderGeometry(2.7, 2.9, 0.62, 8, 1, true).rotateY(0.39).translate(0, 0.42, 0), c, BRICK),
      part(new THREE.TorusGeometry(2.72, 0.16, 6, 8).rotateX(Math.PI / 2).translate(0, 0.74, 0), l, S),
      part(new THREE.CylinderGeometry(2.55, 2.55, 0.5, 8, 1, true).rotateY(0.39).translate(0, 0.5, 0), '#5a6a70', S),
      part(cyl(0.62, 0.9, 1.1, 8, [0, 0.7, 0]), c, S),
      part(cyl(1.35, 0.5, 0.34, 16, [0, 1.36, 0]), l, S),
      part(torus(1.33, 0.07, [0, 0, 0], 20).rotateX(1.57).translate(0, 1.54, 0), c, S),
      part(cyl(1.24, 1.24, 0.03, 16, [0, 1.5, 0]), '#4a97a8', { metal: 0.9 }),
      part(cyl(0.34, 0.5, 0.7, 8, [0, 1.75, 0]), c, S),
      part(cyl(0.46, 0.4, 0.12, 8, [0, 2.14, 0]), l, S),
      // the lamplighter, in stone, holding the town's last light
      part(cyl(0.17, 0.36, 0.95, 10, [0, 2.65, 0]), '#9a969e', S),
      part(cyl(0.2, 0.2, 0.36, 9, [0, 3.2, 0]), '#9a969e', S),
      part(ball(0.17, [0, 3.52, 0.02]), '#a8a4ac', S),
      part(new THREE.ConeGeometry(0.24, 0.34, 9).translate(0, 3.7, -0.03), '#8a8690', S),
      part(cyl(0.06, 0.07, 0.62, 6, [0.36, 3.6, 0.1]).rotateZ(-0.05), '#9a969e', S),
      part(cyl(0.05, 0.06, 0.5, 6, [0, 0, 0]).rotateX(1.0).translate(-0.24, 3.1, 0.22), '#9a969e', S),
      part(torus(0.3, 0.045, [0.54, 4.12, 0.1], 18), AU, GOLD),
      part(new THREE.OctahedronGeometry(0.21).scale(0.8, 1.35, 0.8).translate(0.54, 4.12, 0.1), '#ffd98a', { emis: 2.4, flat: true }),
      part(
        new THREE.CircleGeometry(2.6, 8)
          .rotateX(-Math.PI / 2)
          .rotateY(0.39)
          .translate(0, 0.6, 0),
        '#2f7a90',
        { metal: 0.9 },
      ),
    ];
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.39,
      x = Math.cos(a) * 2.76,
      z = Math.sin(a) * 2.76;
    g.push(part(box(0.44, 0.92, 0.44, [0, 0.46, 0]).rotateY(-a).translate(x, 0, z), l, S));
    if (i % 2)
      g.push(
        part(cyl(0.1, 0.14, 0.16, 8, [x, 1.0, z]), '#2b2e36', IRON),
        part(ball(0.13, [x, 1.16, z]), '#ffc46a', { pat: PAT.WINDOW, emis: 2.2 }),
      );
    else g.push(part(cyl(0.2, 0.14, 0.2, 8, [x, 1.02, z]), '#a8603a'));
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57;
    g.push(part(ball(0.14, [Math.cos(a) * 0.72, 0.98, Math.sin(a) * 0.72]), AU, GOLD));
  }
  k.add(merge(g), 0, 0);
  for (let i = 0; i < 8; i += 2) {
    const a = i * 0.785 + 0.39;
    k.leaves.blob(
      V(Math.cos(a) * 2.76, heightAt(0, 0) + 1.24, Math.sin(a) * 2.76),
      0.24,
      14,
      0.22,
      k.pick(['#d85a7a', '#e8b040', '#c8d0ff']),
    );
  }
  k.block(0, 0, 3.05);
  k.lamp(0.5, 4.0, 0.1, 10, [2.8, 1.8, 0.75], 0.05);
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
  // barrel roof in patched cloth
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 7; j++) {
      const a = -1.25 + (j + 0.5) * (2.5 / 7);
      g.push(
        part(
          box(0.47, 0.05, 0.42, [0, 0, 0], [a, 0, 0]).translate(-1.38 + i * 0.46, 2.3 + Math.cos(a) * 0.72, Math.sin(a) * 1.02),
          (i + j) % 5 === 2 ? '#c89a4a' : i % 2 ? '#8a3a5a' : '#a84a6a',
          CLOTH,
        ),
      );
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
    g.push(
      part(box(0.18, 0.26, 0.18, [x, 2.12, 0.98]), c, { pat: PAT.WINDOW, emis: 2.4 }),
      part(box(0.22, 0.05, 0.22, [x, 2.27, 0.98]), '#2b2e36', IRON),
    );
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
      part(box(0.15, 0.22, 0.15, [1.05, 1.1, 0]), '#ffc46a', { pat: PAT.WINDOW, emis: 2.4 }),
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
