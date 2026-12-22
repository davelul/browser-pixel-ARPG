import * as THREE from 'three';
import { merge, part, PAT, roughen, type PartOpts } from '../engine/util';
import { V, type Kit, type Place } from './kit';
import { heightAt } from './terrain';

/** Landmarks for the far lands: ice, sea, desert, storm and throne. */
type G = THREE.BufferGeometry;
type C3 = [number, number, number];
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z),
  slab = (x: number, y: number, z: number, n = 2) => new THREE.BoxGeometry(x, y, z, n, n, n),
  cyl = (a: number, b: number, h: number, n = 10, m = 1, open = false) => new THREE.CylinderGeometry(a, b, h, n, m, open),
  cone = (r: number, h: number, n = 8, m = 1) => new THREE.ConeGeometry(r, h, n, m),
  sph = (r: number, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h),
  dome = (r: number, w = 16, h = 7) => new THREE.SphereGeometry(r, w, h, 0, 6.2832, 0, 1.5708),
  tor = (r: number, t: number, n = 20, arc = 6.2832) => new THREE.TorusGeometry(r, t, 7, n, arc),
  oct = (r: number) => new THREE.OctahedronGeometry(r),
  lathe = (pts: [number, number][], n = 16) =>
    new THREE.LatheGeometry(
      pts.map(([x, y]) => new THREE.Vector2(x, y)),
      n,
    );
const ST: PartOpts = { pat: PAT.STONE },
  SF: PartOpts = { pat: PAT.STONE, flat: true },
  MA: PartOpts = { pat: PAT.MARBLE },
  GL: PartOpts = { pat: PAT.GLYPH },
  IC: PartOpts = { pat: PAT.GLACIER, flat: true },
  PL: PartOpts = { pat: PAT.PLANK },
  CL: PartOpts = { pat: PAT.CLOTH },
  AU: PartOpts = { metal: 1 },
  IR: PartOpts = { metal: 0.8 };
const GOLD = '#d9a441';
const off = (x: number, z: number, ry: number, dx: number, dz: number): [number, number] => [
  x + dx * Math.cos(ry) + dz * Math.sin(ry),
  z - dx * Math.sin(ry) + dz * Math.cos(ry),
];
const tube = (pts: THREE.Vector3[], r: number, n = 20, m = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, m);

// ------------------------------------------------------------------ ice
/** Fir under snow. Three shapes, drawn many times. */
export function pine(k: Kit, x: number, z: number, s: number) {
  const i = Math.floor(k.R() * 3);
  k.inst(
    `pine${i}`,
    () => {
      const g: G[] = [part(cyl(0.12, 0.24, 1.3, 7).translate(0, 0.6, 0), '#6a5040', { pat: PAT.BARK })],
        n = 5 + (i % 2);
      for (let j = 0; j < n; j++) {
        const t = j / n,
          r = (1.75 - t * 1.4) * (i === 2 ? 0.8 : 1),
          c = cone(r, 1.5 - t * 0.45, 11, 3),
          p = c.attributes.position;
        for (let q = 0; q < p.count; q++) {
          const a = Math.atan2(p.getZ(q), p.getX(q)),
            d = Math.hypot(p.getX(q), p.getZ(q)) / r;
          p.setY(q, p.getY(q) - d * d * 0.28 + Math.sin(a * 5 + j * 2 + i) * 0.1 * d);
        }
        c.computeVertexNormals();
        g.push(part(c.rotateY(j * 1.3).translate(Math.sin(j * 2 + i) * 0.06, 1.35 + j * 0.78, 0), '#2f5a50', { pat: PAT.PINE }));
      }
      return merge(g);
    },
    x,
    z,
    { s, ry: k.R() * 6.28, y: -0.1, rz: k.rnd(-0.05, 0.05) },
    k.pick(['#ffffff', '#d8e8ff', '#cfe0d8']),
  );
  k.block(x, z, 0.5 * s);
}
/** A burst of ice blades. */
export function iceSpikes(k: Kit, x: number, z: number, s: number, glow = false) {
  const i = Math.floor(k.R() * 3);
  k.inst(
    `spike${i}`,
    () => {
      const g: G[] = [];
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4 + i,
          d = j ? 0.25 + (j % 3) * 0.16 : 0,
          h = j ? 0.8 + ((j * 7 + i * 3) % 5) * 0.28 : 2.5;
        g.push(
          part(
            cyl(0.02, 0.2 + h * 0.06, h, 5)
              .translate(0, h / 2, 0)
              .rotateX(j ? 0.24 + (j % 2) * 0.24 : 0.06)
              .rotateY(a)
              .translate(Math.sin(a) * d, -0.1, Math.cos(a) * d),
            j % 2 ? '#8fc6e8' : '#b4def2',
            IC,
          ),
        );
      }
      return merge(g);
    },
    x,
    z,
    { s, ry: k.R() * 6.28 },
  );
  k.block(x, z, 0.55 * s);
  if (glow) k.lamp(x, 1.2 * s, z, 4.5, [0.35, 1.0, 1.9], 0.04);
}
/** Log house with dragon heads on the gables and light in the door. */
export function longhouse(k: Kit, x: number, z: number, ry: number) {
  const L = 7,
    W = 4,
    H = 1.9,
    g: G[] = [part(box(L + 0.5, 0.3, W + 0.5).translate(0, 0.1, 0), '#6d7480', ST)];
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1])
      g.push(
        part(
          cyl(0.17, 0.17, L + 0.4, 8)
            .rotateZ(Math.PI / 2)
            .translate(0, 0.4 + i * 0.3, (s * W) / 2),
          i % 2 ? '#7a5638' : '#6a4a30',
          PL,
        ),
        part(
          cyl(0.17, 0.17, W + 0.4, 8)
            .rotateX(Math.PI / 2)
            .translate((s * L) / 2, 0.4 + i * 0.3, 0),
          i % 2 ? '#7a5638' : '#6a4a30',
          PL,
        ),
      );
  for (const s of [-1, 1]) {
    g.push(
      part(
        slab(L + 1.3, 0.24, 3.35)
          .rotateX(s * 0.78)
          .translate(0, H + 1.45, s * 1.12),
        '#54606a',
        { pat: PAT.ROOF },
      ),
    );
    const tri = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(0, 2.0)]);
    g.push(
      part(
        new THREE.ExtrudeGeometry(tri, { depth: 0.15, bevelEnabled: false }).rotateY(Math.PI / 2).translate((s * L) / 2 - 0.07, H + 0.2, 0),
        '#6a4a30',
        PL,
      ),
    );
    // crossed gable boards ending in heads
    for (const q of [-1, 1])
      g.push(
        part(
          box(0.13, 4.1, 0.26)
            .translate(0, 2.05, 0)
            .rotateX(q * 0.8)
            .translate(s * (L / 2 + 0.68), H - 0.25, q * -2.45),
          '#8a4a34',
          PL,
        ),
        part(
          cone(0.17, 0.7, 6)
            .rotateX(q * 1.25)
            .translate(s * (L / 2 + 0.68), H + 2.72, q * 0.72),
          '#8a4a34',
          PL,
        ),
      );
  }
  g.push(
    part(box(1.15, 1.75, 0.2).translate(0.9, 1.05, W / 2 + 0.14), '#3a2618', PL),
    part(box(0.9, 1.5, 0.08).translate(0.9, 1.0, W / 2 + 0.26), '#ffb45a', { pat: PAT.WINDOW, emis: 1.5 }),
    ...[-2.2, -0.9].map((q) => part(box(0.55, 0.5, 0.1).translate(q, 1.3, W / 2 + 0.2), '#ffb45a', { pat: PAT.WINDOW, emis: 1.9 })),
    part(box(0.7, 1.2, 0.7).translate(-1.6, H + 2.6, 0), '#6d7480', { pat: PAT.BRICK }),
  );
  for (let i = 0; i < 4; i++)
    g.push(
      part(
        cyl(0.36, 0.36, 0.08, 14)
          .rotateX(Math.PI / 2)
          .translate(-3 + i * 0.95 + (i > 1 ? 2.3 : 0), 0.85, W / 2 + 0.24),
        ['#a83a32', '#3a6a9a', '#c9963a', '#3a6a9a'][i],
        PL,
      ),
      part(sph(0.11, 8, 6).translate(-3 + i * 0.95 + (i > 1 ? 2.3 : 0), 0.85, W / 2 + 0.28), '#c0c4cc', IR),
    );
  k.add(merge(g), x, z, { ry });
  for (const q of [-2.2, 0, 2.2]) k.block(...off(x, z, ry, q, 0), 2.2);
  const [lx, lz] = off(x, z, ry, 0.6, 3);
  k.lamp(lx, 1.4, lz, 6.5, [2.8, 1.35, 0.45], 0.08);
  k.smokes.push(V(...tri(off(x, z, ry, -1.6, 0), 5.6)));
}
const tri = ([a, b]: [number, number], y: number): C3 => [a, heightAt(a, b) + y, b];
/** Head, shoulder and hand of a giant that froze while climbing out. */
export function frozenGiant(k: Kit, x: number, z: number, ry: number, s = 1) {
  const C = '#8fb4cc',
    D = '#6f94b4',
    O: PartOpts = { pat: PAT.GLACIER },
    g = [
      part(roughen(sph(2.1, 24, 16).scale(1.25, 0.85, 0.95), 0.22, 1.5, 4).translate(0, 0.3, -0.8), D, O),
      ...[-1, 1].flatMap((q) => [
        part(roughen(sph(1.15, 18, 12).scale(1.1, 1, 1), 0.24, 1.9, q * 7).translate(q * 2.0, 1.25, -0.5), C, O),
        ...[0, 1, 2].map((i) =>
          part(
            cone(0.24, 1.3 - i * 0.25, 5)
              .rotateZ(-q * (0.35 + i * 0.4))
              .translate(q * (1.7 + i * 0.55), 2.45 - i * 0.35, -0.7),
            '#b4def2',
            IC,
          ),
        ),
        part(roughen(cyl(0.6, 0.75, 2.2, 10, 4).rotateX(0.7), 0.2, 2, q).translate(q * 2.6, 0.5, 0.5), D, O),
      ]),
      part(roughen(sph(1.2, 20, 16).scale(0.95, 1.2, 1), 0.14, 1.8, 8).translate(0, 2.5, 0.1), C, O),
      part(roughen(slab(1.75, 0.42, 0.6, 3), 0.15, 2, 3).translate(0, 2.95, 0.98), D, O),
      part(roughen(slab(0.44, 0.85, 0.5, 3), 0.15, 2, 6).translate(0, 2.48, 1.24), C, O),
      part(roughen(cone(0.85, 2.0, 9, 5).rotateX(Math.PI), 0.3, 2.2, 7).translate(0, 1.2, 0.85), '#cfe6f4', O),
      ...[-1, 1].flatMap((q) => [
        part(sph(0.17, 9, 7).translate(q * 0.48, 2.66, 1.12), '#7fe0ff', { emis: 2.0 }),
        part(
          tube([V(q * 0.9, 3.2, 0), V(q * 1.7, 3.5, 0.1), V(q * 2.1, 4.1, 0.5), V(q * 1.9, 4.8, 0.8)], 0.2, 12).scale(1, 1, 1),
          '#d8e2ea',
          { pat: PAT.BONE },
        ),
      ]),
    ];
  // the hand, reaching out of the ground
  const H = (px: number, pz: number) => {
    g.push(part(roughen(slab(1.5, 1.1, 0.7, 4), 0.2, 1.6, 9).translate(px, 0.7, pz), C, O));
    for (let i = 0; i < 4; i++)
      g.push(
        part(
          tube(
            [
              V(px - 0.55 + i * 0.37, 1.1, pz),
              V(px - 0.6 + i * 0.4, 1.9 - Math.abs(i - 1.5) * 0.12, pz + 0.25),
              V(px - 0.6 + i * 0.4, 1.95, pz + 0.95),
            ],
            0.2,
            9,
          ),
          C,
          O,
        ),
      );
    g.push(part(tube([V(px - 0.7, 0.6, pz + 0.1), V(px - 1.1, 0.9, pz + 0.5), V(px - 0.9, 1.2, pz + 0.9)], 0.2, 8), C, O));
  };
  H(4.0, 1.9);
  H(-3.8, 2.3);
  k.add(merge(g), x, z, { ry, s, y: -0.2 });
  k.block(x, z, 2.6 * s);
  k.block(...off(x, z, ry, 4.0 * s, 1.9 * s), 1.0 * s);
  k.block(...off(x, z, ry, -3.8 * s, 2.3 * s), 1.0 * s);
  const [lx, lz] = off(x, z, ry, 0, 2.6 * s);
  k.lamp(lx, 2.4, lz, 6, [0.35, 1.2, 2.2], 0.05);
}
/** Cairn topped with a fire bowl. */
export function warden(k: Kit, x: number, z: number, s = 1) {
  const g: G[] = [];
  let y = 0;
  for (let i = 0; i < 7; i++) {
    const r = (0.8 - i * 0.075) * (0.9 + k.R() * 0.2),
      h = 0.3 + k.R() * 0.14;
    g.push(
      part(
        roughen(cyl(r * 0.92, r, h, 8, 2), 0.24, 2.2, i * 7 + x).translate(k.rnd(-0.05, 0.05), y + h / 2, k.rnd(-0.05, 0.05)),
        k.pick(['#6d7888', '#5f6a7a', '#7a8492']),
        SF,
      ),
    );
    y += h * 0.93;
  }
  g.push(
    part(
      lathe(
        [
          [0.1, 0],
          [0.42, 0.1],
          [0.5, 0.32],
          [0.42, 0.3],
          [0.1, 0.14],
        ],
        12,
      ).translate(0, y, 0),
      '#4a4038',
      IR,
    ),
    part(cone(0.27, 0.7, 7, 2).translate(0, y + 0.5, 0), '#ffa040', { emis: 1.9 }),
    part(cone(0.13, 0.95, 6).translate(0.07, y + 0.62, 0.03), '#ffd48a', { emis: 2.2 }),
  );
  k.add(merge(g), x, z, { s, ry: k.R() * 6 });
  k.block(x, z, 0.8 * s);
  k.lamp(x, y * s + 0.7, z, 6, [2.9, 1.3, 0.4], 0.14);
}

// ------------------------------------------------------------------ sea
const CORAL = ['#e8607a', '#f08a5a', '#c85ac0', '#4ac0b8', '#f0c060'];
export function coral(k: Kit, x: number, z: number, s: number, col?: string) {
  const i = Math.floor(k.R() * 5);
  k.inst(
    `coral${i}`,
    () => {
      const g: G[] = [];
      if (i < 2) {
        // antlers
        const grow = (a: THREE.Vector3, d: THREE.Vector3, l: number, r: number, n: number, q: number) => {
          const b = a.clone().addScaledVector(d, l);
          g.push(k.limb(a, b, r, r * 0.72, '#ffffff', { pat: PAT.HIDE, emis: 0.07 }));
          if (!n) return void g.push(part(sph(r * 0.95, 6, 5).translate(b.x, b.y, b.z), '#ffe8e0', { emis: 0.3 }));
          for (const e of [-1, 1]) {
            const u = d.clone().applyAxisAngle(V(Math.cos(q), 0, Math.sin(q)), e * 0.5);
            grow(b, u.setY(Math.max(0.35, u.y)).normalize(), l * 0.78, r * 0.72, n - 1, q + 1.5);
          }
        };
        for (let j = 0; j < 3 + i; j++)
          grow(
            V(Math.cos(j * 2.1) * 0.12, 0, Math.sin(j * 2.1) * 0.12),
            V(Math.cos(j * 2.1) * 0.5, 1, Math.sin(j * 2.1) * 0.5).normalize(),
            0.5,
            0.11,
            3,
            j,
          );
      } else if (i === 2) {
        // chimneys
        for (let j = 0; j < 8; j++) {
          const h = 0.5 + ((j * 5) % 7) * 0.17,
            a = j * 2.4,
            d = Math.sqrt(j) * 0.2;
          g.push(
            part(
              lathe(
                [
                  [0.1, 0],
                  [0.13, h * 0.5],
                  [0.19, h],
                  [0.13, h],
                  [0.09, h - 0.2],
                ],
                9,
              )
                .rotateX(0.14)
                .rotateY(a)
                .translate(Math.cos(a) * d, 0, Math.sin(a) * d),
              '#ffffff',
              { pat: PAT.HIDE, emis: 0.06 },
            ),
          );
        }
      } else if (i === 3) {
        // fans
        for (let j = 0; j < 3; j++) {
          const f = new THREE.CircleGeometry(0.85 - j * 0.15, 14, 0.25, 2.64),
            p = f.attributes.position;
          for (let q = 0; q < p.count; q++) p.setZ(q, Math.sin(p.getX(q) * 5 + j) * 0.1);
          const m = f.clone().rotateY(Math.PI);
          for (const o of [f, m]) {
            o.computeVertexNormals();
            g.push(part(o.rotateY(j * 1.1).translate(0, -0.05, 0), '#ffffff', { pat: PAT.HIDE, emis: 0.12, wind: 0.25 }));
          }
        }
      } else {
        // brain
        for (const [a, b, r] of [
          [0, 0, 0.62],
          [0.6, 0.2, 0.36],
          [-0.4, 0.45, 0.3],
        ])
          g.push(part(roughen(dome(r, 14, 6), 0.35, 9, r * 9).translate(a, -0.03, b), '#ffffff', { pat: PAT.FUNGUS }));
      }
      return merge(g);
    },
    x,
    z,
    { s, ry: k.R() * 6.28, y: -0.04 },
    col ?? k.pick(CORAL),
  );
  if (s > 0.7) k.block(x, z, 0.45 * s);
}
/** Tall weed that sways. */
export function kelp(k: Kit, x: number, z: number, s = 1) {
  k.inst(
    'kelp',
    () => {
      const g: G[] = [];
      for (let j = 0; j < 5; j++) {
        const h = 1.5 + (j % 3) * 0.6,
          f = new THREE.PlaneGeometry(0.2, h, 2, 8).translate(0, h / 2, 0),
          p = f.attributes.position;
        for (let q = 0; q < p.count; q++) {
          const y = p.getY(q);
          p.setX(q, p.getX(q) * (1 - (y / h) * 0.7) + Math.sin(y * 2.3 + j) * 0.13);
          p.setZ(q, Math.sin(y * 1.7 + j * 2) * 0.16);
        }
        const b = f.clone().rotateY(Math.PI);
        for (const o of [f, b]) {
          o.computeVertexNormals();
          g.push(part(o.rotateY(j * 1.25).translate(Math.cos(j * 2.4) * 0.16, 0, Math.sin(j * 2.4) * 0.16), '#ffffff', { wind: 1.1 }));
        }
      }
      return merge(g);
    },
    x,
    z,
    { s, ry: k.R() * 6 },
    k.pick(['#2f6a4a', '#3f7a3a', '#5a7a34', '#2a5f5a']),
  );
}
/** Giant clam with a pearl that lights the place. */
export function clam(k: Kit, x: number, z: number, ry: number, s = 1) {
  const shell = (up: number) => {
    const d = dome(1.6, 26, 9),
      p = d.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)),
        w = Math.hypot(p.getX(i), p.getZ(i)) / 1.6,
        q = 1 + Math.cos(a * 11) * 0.09 * w;
      p.setXYZ(i, p.getX(i) * q * 1.15, p.getY(i) * 0.55 + Math.cos(a * 11) * 0.1 * w * w, p.getZ(i) * q);
    }
    d.computeVertexNormals();
    return up ? d.translate(0, 0, 1.5).rotateX(-1.05).translate(0, 0.5, -1.4) : d.scale(1, -1, 1);
  };
  const low = shell(0);
  low.index!.array.reverse();
  low.computeVertexNormals();
  k.add(
    merge([
      part(low.translate(0, 0.82, 0), '#b89a9a', MA),
      part(shell(1), '#c8a8a8', MA),
      part(roughen(sph(1.35, 22, 8).scale(1.1, 0.22, 1), 0.25, 3, 2).translate(0, 0.8, 0), '#d86a86', { pat: PAT.FUNGUS, emis: 0.1 }),
      part(sph(0.52, 22, 16).translate(0, 1.22, 0.1), '#f4ecff', { emis: 0.75, metal: 0.3 }),
    ]),
    x,
    z,
    { ry, s },
  );
  k.block(x, z, 1.75 * s);
  const [lx, lz] = off(x, z, ry, 0, 0.8);
  k.lamp(lx, 2, lz, 7, [1.1, 1.5, 1.9], 0.03);
}
/** Broken hull of a ship lying on its side. */
export function wreck(k: Kit, x: number, z: number, ry: number, s = 1) {
  const g: G[] = [],
    n = 11,
    W = '#5a4a3c',
    w = (t: number) => Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI * 0.5) * 2.1 * (t > 0.75 ? 1 - (t - 0.75) * 1.7 : 1);
  g.push(part(tube([V(-6.6, 1.9, 0), V(-5.6, 0.4, 0), V(-2, -0.05, 0), V(3, 0, 0), V(6, 0.5, 0)], 0.24, 22), W, PL));
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1),
      px = -5.4 + t * 11,
      r = w(t),
      h = 2.5 + (t < 0.2 ? 0.7 : 0);
    for (const q of [-1, 1]) {
      const cut = q > 0 && i > 3 && i < 8 ? 0.55 : 1;
      g.push(
        part(tube([V(px, 0, 0), V(px, 0.35, q * r * 0.72), V(px, 1.2, q * r), V(px, h * cut, q * r * 0.93)], 0.13, 10, 6), '#4a3c30', PL),
      );
    }
  }
  for (const q of [-1, 1])
    for (let j = 0; j < 7; j++) {
      const y = 0.28 + j * 0.34;
      for (let i = 0; i < n - 1; i++) {
        if (q > 0 && i > 2 && i < 8 && j > 1) continue;
        if (k.R() < 0.16) continue;
        const a = i / (n - 1),
          b = (i + 1) / (n - 1),
          f = (t: number) => q * w(t) * Math.min(1, 0.55 + j * 0.16),
          za = f(a),
          zb = f(b),
          L = Math.hypot(1.1, zb - za);
        g.push(
          part(
            box(L + 0.06, 0.31, 0.08)
              .rotateX(q * (0.7 - j * 0.12))
              .rotateY(-Math.atan2(zb - za, 1.1))
              .translate(-5.4 + (a + b) * 5.5, y, (za + zb) / 2),
            k.pick(['#6a5644', '#5c4b3c', '#74604a', '#4f5a4c']),
            PL,
          ),
        );
      }
    }
  g.push(
    part(cyl(0.2, 0.28, 5.2, 9).rotateZ(-0.35).translate(1.2, 2.5, 0), '#5a4636', PL),
    part(cyl(0.09, 0.09, 3.4, 7).rotateX(1.45).rotateZ(-0.35).translate(2.0, 4.2, 0), '#5a4636', PL),
    part(new THREE.PlaneGeometry(2.2, 2.6, 6, 6).rotateY(1.4).translate(1.75, 3.0, 0.2), '#8a9a94', { pat: PAT.CLOTH, wind: 0.8 }),
    part(new THREE.PlaneGeometry(2.2, 2.6, 6, 6).rotateY(1.4 + Math.PI).translate(1.75, 3.0, 0.2), '#8a9a94', {
      pat: PAT.CLOTH,
      wind: 0.8,
    }),
    part(cone(0.3, 1.5, 7).rotateZ(1.1).translate(-7.0, 2.4, 0), GOLD, AU),
    part(box(0.4, 0.5, 0.35).translate(5.7, 2.9, 1.2), '#7affd8', { pat: PAT.WINDOW, emis: 1.8 }),
  );
  k.add(merge(g), x, z, { ry, s, rx: 0.2, y: -0.25 });
  for (let i = -2; i <= 2; i++) k.block(...off(x, z, ry, i * 2.4 * s, 0), 1.7 * s);
  k.lamp(...tri(off(x, z, ry, 4.4 * s, 2.4 * s), 1.8), 6, [0.4, 1.9, 1.5], 0.06);
}
export function anchor(k: Kit, x: number, z: number, ry: number, s = 1) {
  k.add(
    merge([
      part(cyl(0.1, 0.13, 2.4, 8).translate(0, 1.3, 0), '#58645f', IR),
      part(tor(0.95, 0.13, 16, 3.14).rotateZ(Math.PI).translate(0, 1.0, 0), '#58645f', IR),
      part(box(1.3, 0.13, 0.13).translate(0, 2.2, 0), '#6a5a44', PL),
      part(tor(0.22, 0.06, 12).translate(0, 2.7, 0), '#58645f', IR),
      ...[-1, 1].map((q) => part(cone(0.24, 0.5, 4).translate(q * 0.95, 1.15, 0), '#58645f', IR)),
    ]),
    x,
    z,
    { ry, s, rz: 0.35, y: -0.3 },
  );
  k.block(x, z, 0.6 * s);
}
/** King of the sea, trident raised, up to the waist in the floor. */
export function seaKing(k: Kit, x: number, z: number, ry: number, col = '#9fb0a8', s = 1) {
  k.add(
    merge([
      part(cyl(1.5, 1.8, 0.6, 10).translate(0, 0.25, 0), col, MA),
      part(roughen(cyl(0.62, 0.95, 1.7, 12, 5), 0.12, 2, 3).translate(0, 1.3, 0), col, MA),
      part(roughen(sph(0.86, 16, 12).scale(1.15, 0.85, 0.8), 0.1, 2, 5).translate(0, 2.5, 0), col, MA),
      part(sph(0.44, 14, 12).scale(1, 1.15, 1).translate(0, 3.55, 0.08), col, MA),
      part(roughen(cone(0.44, 1.1, 9, 4).rotateX(Math.PI), 0.25, 4, 3).translate(0, 3.0, 0.4), col, MA),
      part(tube([V(-0.8, 2.8, 0), V(-1.35, 2.3, 0.2), V(-1.0, 1.9, 0.75)], 0.23, 10), col, MA),
      part(tube([V(0.8, 2.8, 0), V(1.45, 3.0, 0.3), V(1.5, 3.7, 0.6)], 0.23, 10), col, MA),
      part(cyl(0.06, 0.06, 4.8, 7).translate(1.5, 3.1, 0.65), GOLD, AU),
      part(box(0.95, 0.09, 0.09).translate(1.5, 5.2, 0.65), GOLD, AU),
      ...[-1, 0, 1].map((q) => part(cone(0.1, 0.9, 5).translate(1.5 + q * 0.42, 5.7 + (q ? 0 : 0.15), 0.65), GOLD, AU)),
      ...[0, 1, 2, 3, 4, 5, 6].map((i) =>
        part(cone(0.09, 0.44, 4).translate(Math.cos(i * 0.9) * 0.36, 4.15, 0.08 + Math.sin(i * 0.9) * 0.36), GOLD, AU),
      ),
      part(tor(0.39, 0.06, 18).rotateX(1.57).translate(0, 3.95, 0.08), GOLD, AU),
    ]),
    x,
    z,
    { ry, s },
  );
  k.block(x, z, 1.7 * s);
}

// ------------------------------------------------------------------ desert
export function palm(k: Kit, x: number, z: number, s: number) {
  const i = Math.floor(k.R() * 3);
  k.inst(
    `palm${i}`,
    () => {
      const top = V(0.5 + i * 0.35, 3.7 + i * 0.4, 0),
        pts = [V(0, -0.2, 0), V(0.1, 1.3, 0), V(top.x * 0.55, 2.6, 0), top],
        g: G[] = [part(tube(pts, 0.17, 14, 8), '#8a6a48', { pat: PAT.BARK })];
      for (let j = 0; j < 11; j++) {
        const a = j * 0.571 + i,
          L = 2.0 + (j % 3) * 0.25,
          f = new THREE.PlaneGeometry(0.62, L, 4, 7).rotateX(-Math.PI / 2).translate(0, 0, L / 2),
          p = f.attributes.position,
          drop = 0.34 + (j % 2) * 0.24;
        for (let q = 0; q < p.count; q++) {
          const t = p.getZ(q) / L,
            u = p.getX(q);
          p.setXYZ(
            q,
            u * Math.sin(Math.min(1, t * 1.3 + 0.12) * 3.0) * (1 + 0.2 * Math.cos(t * 40)),
            0.5 * t - drop * t * t * 3.4 - Math.abs(u) * 0.75,
            p.getZ(q) * (1 - t * 0.2),
          );
        }
        const b = f.clone();
        b.index!.array.reverse();
        for (const o of [f, b]) {
          o.computeVertexNormals();
          g.push(part(o.rotateY(a).translate(top.x, top.y, top.z), j % 2 ? '#6a8a34' : '#557a30', { wind: 0.6 }));
        }
      }
      for (let j = 0; j < 4; j++)
        g.push(
          part(sph(0.15, 8, 6).translate(top.x + Math.cos(j * 1.6) * 0.2, top.y - 0.16, Math.sin(j * 1.6) * 0.2), '#6a4a2a', {
            pat: PAT.HIDE,
          }),
        );
      return merge(g);
    },
    x,
    z,
    { s, ry: k.R() * 6.28 },
  );
  k.block(x, z, 0.32 * s);
}
export function cactus(k: Kit, x: number, z: number, s: number) {
  const i = Math.floor(k.R() * 2);
  k.inst(
    `cactus${i}`,
    () => {
      const col = '#5a7a44',
        O: PartOpts = { pat: PAT.HIDE },
        rib = (g: G, cx = 0, cz = 0) => {
          const p = g.attributes.position;
          for (let q = 0; q < p.count; q++) {
            const a = Math.atan2(p.getZ(q) - cz, p.getX(q) - cx),
              m = 1 + Math.cos(a * 8) * 0.1;
            p.setX(q, cx + (p.getX(q) - cx) * m);
            p.setZ(q, cz + (p.getZ(q) - cz) * m);
          }
          g.computeVertexNormals();
          return g;
        },
        g: G[] = [part(rib(new THREE.CapsuleGeometry(0.28, 1.7, 5, 24).translate(0, 1.05, 0)), col, O)];
      for (const q of i ? [-1, 1] : [1])
        g.push(
          part(
            tube(
              [V(0, 0.95 + q * 0.12, 0), V(q * 0.55, 1.0 + q * 0.12, 0), V(q * 0.72, 1.4, 0), V(q * 0.72, 2.0 + q * 0.15, 0)],
              0.16,
              12,
              9,
            ),
            col,
            O,
          ),
          part(sph(0.16, 9, 6).translate(q * 0.72, 2.0 + q * 0.15, 0), col, O),
        );
      g.push(part(roughen(sph(0.14, 8, 6), 0.5, 9, 2).translate(0.05, 2.22, 0), '#e8507a', { emis: 0.2 }));
      return merge(g);
    },
    x,
    z,
    { s, ry: k.R() * 6.28 },
  );
  k.block(x, z, 0.4 * s);
}
/** Four-sided needle with a gilded tip. */
export function needle(k: Kit, x: number, z: number, h: number, glow = '#4ae0d0', broken = false) {
  const g = [
    part(slab(1.7, 0.45, 1.7).translate(0, 0.15, 0), '#b08a58', GL),
    part(slab(1.35, 0.3, 1.35).translate(0, 0.5, 0), '#bb9560', GL),
    part(
      cyl(0.46, 0.72, h, 4, 5)
        .rotateY(0.785)
        .translate(0, h / 2 + 0.6, 0),
      '#c09a64',
      { ...GL, flat: true },
    ),
  ];
  if (!broken)
    g.push(
      part(
        cone(0.47, 0.8, 4)
          .rotateY(0.785)
          .translate(0, h + 1.0, 0),
        GOLD,
        { metal: 1, flat: true },
      ),
    );
  for (const [dx, dz, r] of [
    [0, 0.62, 0],
    [0.62, 0, 1.571],
  ] as const)
    g.push(
      part(
        box(0.13, h * 0.42, 0.06)
          .rotateY(r)
          .translate(dx * 0.98, h * 0.42 + 0.6, dz * 0.98),
        glow,
        { pat: PAT.RUNE, emis: 1.2 },
      ),
    );
  k.add(merge(g), x, z, { ry: 0, rz: broken ? 0.09 : 0 });
  k.block(x, z, 1.0);
  k.lamp(x + 0.9, 1.6, z + 0.9, 4.5, [0.3, 1.5, 1.35], 0.03);
}
/** Lion body, king's head. */
export function sphinx(k: Kit, x: number, z: number, ry: number, s = 1) {
  const C = '#c69c62',
    g: G[] = [
      part(slab(3.6, 0.5, 7.4, 3).translate(0, 0.15, 0), '#a88450', GL),
      part(roughen(new THREE.CapsuleGeometry(1.05, 3.1, 8, 18).rotateX(Math.PI / 2), 0.08, 1.4, 3).translate(0, 1.35, -0.9), C, GL),
      part(roughen(sph(1.25, 18, 12).scale(1.05, 1.05, 1), 0.08, 1.5, 6).translate(0, 1.55, -2.5), C, ST),
      part(roughen(sph(1.05, 18, 14).scale(1, 1.3, 0.85), 0.06, 2, 4).translate(0, 2.1, 1.1), C, ST),
      ...[-1, 1].flatMap((q) => [
        part(roughen(new THREE.CapsuleGeometry(0.42, 2.5, 6, 12).rotateX(Math.PI / 2), 0.08, 2, 8).translate(q * 0.78, 0.72, 2.2), C, ST),
        part(
          sph(0.5, 12, 9)
            .scale(1, 0.75, 1.1)
            .translate(q * 0.78, 0.68, 3.55),
          C,
          ST,
        ),
        part(roughen(sph(0.85, 14, 10).scale(0.7, 1, 1.2), 0.06, 2, 3).translate(q * 1.05, 1.1, -2.2), C, ST),
      ]),
      // the head and its cloth
      part(slab(1.05, 1.25, 0.95, 5).translate(0, 3.75, 1.35), C, ST),
      part(sph(0.66, 18, 14).scale(0.92, 1.1, 0.95).translate(0, 3.85, 1.45), C, ST),
      part(box(0.2, 0.34, 0.24).translate(0, 3.75, 2.06), C, ST),
      part(box(0.2, 0.7, 0.2).translate(0, 2.9, 1.95), GOLD, AU),
      ...[-1, 1].flatMap((q) => [
        part(box(0.26, 0.1, 0.1).translate(q * 0.27, 3.98, 2.0), '#4ae0d0', { emis: 1.5 }),
        part(
          slab(0.42, 1.7, 0.7, 3)
            .rotateZ(q * 0.16)
            .translate(q * 0.82, 3.35, 1.3),
          '#2f8f9a',
          { pat: PAT.CLOTH },
        ),
        ...[0, 1, 2, 3, 4].map((j) =>
          part(
            box(0.47, 0.1, 0.76)
              .rotateZ(q * 0.16)
              .translate(q * (0.74 + j * 0.055), 3.95 - j * 0.33, 1.3),
            GOLD,
            AU,
          ),
        ),
      ]),
      part(dome(0.84, 18, 7).scale(1, 0.62, 1).translate(0, 4.25, 1.2), '#2f8f9a', { pat: PAT.CLOTH }),
      part(tor(0.83, 0.08, 20).rotateX(1.57).translate(0, 4.27, 1.2), GOLD, AU),
      part(tube([V(0, 4.45, 1.95), V(0, 4.75, 2.2), V(0, 5.05, 2.0)], 0.09, 8), GOLD, AU),
      part(tube([V(0.6, 1.0, -3.3), V(1.6, 0.6, -3.4), V(1.9, 0.6, -2.0), V(1.7, 0.7, -0.9)], 0.17, 14), C, ST),
    ];
  k.add(merge(g), x, z, { ry, s });
  for (const q of [-2.4, -0.4, 1.6]) k.block(...off(x, z, ry, 0, q * s), 1.5 * s);
  k.lamp(...tri(off(x, z, ry, 0, 4 * s), 3), 6, [0.4, 1.7, 1.6], 0.03);
}
/** Gate between two sloping towers, painted and gilded. */
export function pylon(k: Kit, x: number, z: number, ry: number, s = 1) {
  const C = '#c09a62',
    g: G[] = [];
  for (const q of [-1, 1]) {
    const t = slab(2.6, 4.6, 1.7, 4),
      p = t.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = 1.12 - ((p.getY(i) + 2.3) / 4.6) * 0.26;
      p.setX(i, p.getX(i) * u);
      p.setZ(i, p.getZ(i) * u);
    }
    t.computeVertexNormals();
    g.push(
      part(t.translate(q * 2.45, 2.2, 0), C, GL),
      part(box(2.75, 0.26, 1.8).translate(q * 2.45, 4.6, 0), '#2f8f9a', { pat: PAT.PLASTER }),
      part(box(2.95, 0.18, 2.0).translate(q * 2.45, 4.82, 0), GOLD, AU),
      part(cyl(0.05, 0.06, 4.4, 6).translate(q * 3.0, 4.2, 1.05), '#7a5a38', PL),
      part(new THREE.PlaneGeometry(0.5, 1.5, 3, 6).translate(q * 3.0 + 0.27, 5.55, 1.05), '#b83a34', { pat: PAT.CLOTH, wind: 0.9 }),
    );
  }
  g.push(
    part(slab(2.6, 0.75, 1.3).translate(0, 3.35, 0), C, GL),
    part(cyl(0.5, 0.5, 0.12, 22).rotateX(1.571).translate(0, 3.45, 0.72), GOLD, { metal: 1, emis: 0.5 }),
    ...[-1, 1].flatMap((q) =>
      [0, 1, 2].map((j) =>
        part(
          slab(1.0 - j * 0.2, 0.11, 0.08)
            .rotateZ(q * 0.22)
            .translate(q * (0.95 + j * -0.1), 3.6 - j * 0.14, 0.72),
          ['#2fa0a8', '#c04038', GOLD][j],
          j === 2 ? AU : { pat: PAT.PLASTER },
        ),
      ),
    ),
  );
  k.add(merge(g), x, z, { ry, s });
  for (const q of [-1, 1]) {
    k.block(...off(x, z, ry, q * 2.0 * s, 0), 1.1 * s);
    k.block(...off(x, z, ry, q * 3.2 * s, 0), 1.0 * s);
  }
  k.lamp(...tri(off(x, z, ry, 0, 1.8 * s), 2.8), 7, [2.2, 1.5, 0.5], 0.03);
}
export function sarcophagus(k: Kit, x: number, z: number, ry: number, open = false) {
  const body = (y: number, c: string, o: PartOpts) => {
    const s = new THREE.Shape();
    s.moveTo(-0.32, -1.2);
    s.lineTo(0.32, -1.2);
    s.lineTo(0.55, 0.45);
    s.quadraticCurveTo(0.5, 1.2, 0, 1.25);
    s.quadraticCurveTo(-0.5, 1.2, -0.55, 0.45);
    return part(
      new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 })
        .rotateX(-Math.PI / 2)
        .translate(0, y, 0),
      c,
      o,
    );
  };
  const lid = [
    body(0, '#2f8f9a', { pat: PAT.PLASTER }),
    part(sph(0.33, 14, 10).scale(1, 0.6, 1.1).translate(0, 0.36, -0.75), GOLD, AU),
    ...[0, 1, 2, 3].map((i) =>
      part(box(0.95 - i * 0.08, 0.05, 0.12).translate(0, 0.42, -0.15 + i * 0.36), i % 2 ? '#c04038' : GOLD, i % 2 ? {} : AU),
    ),
  ];
  k.add(
    merge([
      part(slab(1.7, 0.45, 3.0).translate(0, 0.15, 0), '#b08a58', GL),
      body(0.38, '#8a6a40', GL),
      part(box(0.7, 0.05, 1.7).translate(0, 0.8, 0), '#120e0a'),
    ]),
    x,
    z,
    { ry },
  );
  if (open) k.add(merge(lid), ...off(x, z, ry, 0.95, 0.3), { ry: ry + 0.25, rz: -0.75, y: 0.35 });
  else k.add(merge(lid), x, z, { ry, y: 0.78 });
  k.block(x, z, 1.05);
}
export function urn(k: Kit, x: number, z: number, s = 1, col?: string) {
  const i = Math.floor(k.R() * 2);
  k.inst(
    `urn${i}`,
    () =>
      merge([
        part(
          lathe(
            i
              ? [
                  [0.14, 0],
                  [0.34, 0.3],
                  [0.3, 0.62],
                  [0.13, 0.8],
                  [0.19, 0.92],
                  [0.12, 0.9],
                ]
              : [
                  [0.18, 0],
                  [0.4, 0.28],
                  [0.4, 0.5],
                  [0.22, 0.66],
                  [0.26, 0.74],
                  [0.18, 0.72],
                ],
            14,
          ),
          '#ffffff',
          { pat: PAT.PLASTER },
        ),
        part(
          tor(i ? 0.32 : 0.41, 0.025, 14)
            .rotateX(1.57)
            .translate(0, 0.42, 0),
          GOLD,
          AU,
        ),
      ]),
    x,
    z,
    { s, ry: k.R() * 6, rz: k.R() < 0.2 ? 1.4 : 0, y: 0.02 },
    col ?? k.pick(['#b06a42', '#2f8f9a', '#c8a878', '#8a4a3a']),
  );
}

// ------------------------------------------------------------------ storm
/** Copper mast that has been struck more than once. */
export function stormRod(k: Kit, x: number, z: number, h: number) {
  k.add(
    merge([
      part(cyl(0.7, 0.9, 0.35, 8).translate(0, 0.12, 0), '#6a7284', ST),
      part(cyl(0.06, 0.13, h, 8).translate(0, h / 2, 0), '#b8703c', AU),
      ...[0, 1, 2, 3].map((i) =>
        part(
          tor(0.34 - i * 0.055, 0.05, 16)
            .rotateX(1.57)
            .translate(0, h * 0.5 + i * 0.36, 0),
          i % 2 ? '#7fc0ff' : '#c8824a',
          i % 2 ? { emis: 1.7 } : AU,
        ),
      ),
      part(sph(0.2, 12, 9).translate(0, h, 0), '#bfe4ff', { emis: 2.0 }),
      part(cone(0.05, 0.7, 6).translate(0, h + 0.45, 0), '#c8824a', AU),
      ...[0, 1, 2].map((i) =>
        part(tube([V(0.08, h * 0.28, 0), V(0.5, 0.5, 0), V(1.0, 0.03, 0)], 0.03, 8, 5).rotateY(i * 2.1), '#8a6a50', IR),
      ),
    ]),
    x,
    z,
    { ry: k.R() * 6 },
  );
  k.block(x, z, 0.7);
  k.lamp(x, h * 0.8, z, 6, [0.7, 1.3, 2.6], 0.3);
}
/** Windmill of cloth and wood, sails set in the wind. */
export function windVane(k: Kit, x: number, z: number, h: number, ry = 0.785) {
  const g: G[] = [
    part(roughen(cyl(0.75, 1.1, h * 0.45, 9, 3), 0.1, 2, x).translate(0, h * 0.2, 0), '#8a92a4', { pat: PAT.BRICK }),
    part(cyl(0.13, 0.2, h * 0.65, 7).translate(0, h * 0.68, 0), '#6a4e38', PL),
    part(sph(0.26, 10, 8).translate(0, h, 0.42), GOLD, AU),
    part(cyl(0.07, 0.07, 0.6, 6).rotateX(1.57).translate(0, h, 0.2), '#6a4e38', PL),
  ];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.3,
      sail = new THREE.PlaneGeometry(0.75, 1.75, 3, 4).translate(0.36, 1.2, 0).rotateY(0.35),
      back = sail.clone();
    back.index!.array.reverse();
    back.computeVertexNormals();
    for (const o of [sail, back])
      g.push(part(o.rotateZ(a).translate(0, h, 0.46), i % 2 ? '#c8d4e8' : '#4a6aa8', { pat: PAT.CLOTH, wind: 0.2 }));
    g.push(part(box(0.06, 2.1, 0.06).translate(0, 1.05, 0).rotateZ(a).translate(0, h, 0.46), '#6a4e38', PL));
  }
  k.add(merge(g), x, z, { ry });
  k.block(x, z, 1.15);
}
/** Nest of whole trees, with eggs still warm. */
export function dragonNest(k: Kit, x: number, z: number, s = 1) {
  const g: G[] = [part(roughen(dome(2.5, 22, 6).scale(1, 0.24, 1), 0.2, 2, 4), '#4a4038', { pat: PAT.HIDE })];
  for (let i = 0; i < 58; i++) {
    const a = (i / 58) * 6.283 * 3 + k.rnd(-0.1, 0.1),
      r = 2.35 + k.rnd(-0.25, 0.4),
      L = k.rnd(1.7, 3.1);
    g.push(
      part(
        cyl(0.05, 0.12, L, 5)
          .rotateZ(1.571 + k.rnd(-0.32, 0.32))
          .rotateY(-a + 1.571 + k.rnd(-0.35, 0.35))
          .translate(Math.cos(a) * r, 0.2 + (i / 58) * 0.95, Math.sin(a) * r),
        k.pick(['#5a4634', '#6e5a44', '#463a30', '#7a6e60']),
        { pat: PAT.BARK },
      ),
    );
  }
  for (const [a, b, c] of [
    [0, 0.2, '#6a8ad8'],
    [0.85, -0.35, '#7a9ae0'],
    [-0.8, -0.4, '#5a78c0'],
    [0.2, -1.05, '#8aa8e8'],
  ] as const)
    g.push(part(roughen(sph(0.52, 16, 12).scale(1, 1.32, 1), 0.05, 5, a).translate(a, 1.0, b), c, { pat: PAT.SCALE, emis: 0.22 }));
  k.add(merge(g), x, z, { s });
  k.block(x, z, 2.9 * s);
  k.lamp(x, 2, z, 6, [0.7, 1.1, 2.4], 0.12);
}
/** Strings of prayer flags between two poles. */
export function flags(k: Kit, a: [number, number], b: [number, number], h = 3.2) {
  const y = (p: [number, number]) => heightAt(...p) + h,
    A = V(a[0], y(a), a[1]),
    B = V(b[0], y(b), b[1]),
    M = A.clone()
      .lerp(B, 0.5)
      .add(V(0, -0.8, 0)),
    c = new THREE.QuadraticBezierCurve3(A, M, B),
    ry = -Math.atan2(b[1] - a[1], b[0] - a[0]),
    n = Math.round(A.distanceTo(B) / 0.62),
    cx = M.x,
    cz = M.z,
    g: G[] = [part(new THREE.TubeGeometry(c, 14, 0.02, 4), '#3a3a44')];
  for (const p of [a, b]) {
    k.add(part(cyl(0.05, 0.08, h + 0.3, 6).translate(0, h / 2, 0), '#6a4e38', PL), ...p);
    k.block(...p, 0.18);
  }
  for (let i = 1; i < n; i++) {
    const q = c.getPoint(i / n),
      f = new THREE.PlaneGeometry(0.42, 0.5, 2, 3).translate(0, -0.27, 0),
      m = f.clone();
    m.index!.array.reverse();
    m.computeVertexNormals();
    for (const o of [f, m])
      g.push(
        part(o.rotateY(ry).translate(q.x, q.y, q.z), ['#4a7ac8', '#e8e8ee', '#c8483c', '#4a9a5a', '#e0b040'][i % 5], {
          pat: PAT.CLOTH,
          wind: 0.9,
        }),
      );
  }
  k.raw(merge(g), cx, cz);
}
/** Slab of mountain that forgot to fall. */
export function floater(k: Kit, x: number, z: number, y: number, s: number) {
  const i = Math.floor(k.R() * 3);
  k.inst(
    `isle${i}`,
    () =>
      merge([
        part(roughen(cone(1.2, 2.2, 9, 5).rotateX(Math.PI), 0.55, 1.6, i * 13 + 2).translate(0, -1.0, 0), '#6c7488', SF),
        part(roughen(cyl(1.2, 1.15, 0.3, 11, 2), 0.2, 1.6, i * 13 + 2).translate(0, 0.1, 0), '#8a94a4', ST),
      ]),
    x,
    z,
    { y, s, ry: k.R() * 6 },
  );
}

// ------------------------------------------------------------------ throne
const DARK = '#3a3442';
export function kingsPillar(k: Kit, x: number, z: number, h: number, whole = true) {
  const g: G[] = [
    part(slab(1.5, 0.32, 1.5).translate(0, 0.12, 0), DARK, MA),
    part(
      lathe(
        [
          [0.72, 0],
          [0.72, 0.12],
          [0.58, 0.22],
          [0.5, 0.34],
        ],
        18,
      ).translate(0, 0.28, 0),
      GOLD,
      AU,
    ),
  ];
  const c = cyl(0.45, 0.5, h, 24, 5),
    p = c.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      m = 1 - 0.09 * Math.max(0, Math.cos(a * 12)),
      top = !whole && p.getY(i) > h / 2 - 0.01 ? Math.sin(a * 2 + x) * 0.5 : 0;
    p.setXYZ(i, p.getX(i) * m, p.getY(i) + top, p.getZ(i) * m);
  }
  c.computeVertexNormals();
  g.push(part(c.translate(0, h / 2 + 0.5, 0), DARK, MA));
  if (whole)
    g.push(
      part(
        lathe(
          [
            [0.46, 0],
            [0.56, 0.1],
            [0.52, 0.2],
            [0.8, 0.62],
            [0.8, 0.72],
          ],
          18,
        ).translate(0, h + 0.42, 0),
        GOLD,
        AU,
      ),
      part(slab(1.6, 0.26, 1.6).translate(0, h + 1.24, 0), DARK, MA),
    );
  k.add(merge(g), x, z, { ry: 0.785 });
  k.block(x, z, 0.85);
}
/** The high seat, on its steps, under a torn canopy. */
export function throne(k: Kit, x: number, z: number, ry: number, s = 1) {
  const g: G[] = [];
  for (let i = 0; i < 4; i++)
    g.push(part(box(6.4 - i * 1.1, 0.24, 4.6 - i * 0.85).translate(0, 0.1 + i * 0.23, -i * 0.15), i % 2 ? '#2c2834' : '#454050', MA));
  g.push(
    part(slab(1.7, 0.65, 1.3).translate(0, 1.2, -0.7), DARK, MA),
    part(box(1.35, 0.16, 1.1).translate(0, 1.58, -0.62), '#8a1f2a', CL),
    part(slab(1.7, 3.4, 0.34, 3).translate(0, 2.6, -1.3), DARK, MA),
    part(box(1.2, 2.2, 0.1).translate(0, 2.6, -1.09), '#8a1f2a', CL),
    ...[-1, 1].flatMap((q) => [
      part(slab(0.3, 0.75, 1.25).translate(q * 0.86, 1.85, -0.65), DARK, MA),
      part(sph(0.21, 12, 9).translate(q * 0.86, 2.3, -0.08), GOLD, AU),
      part(box(0.12, 3.6, 0.42).translate(q * 0.9, 2.7, -1.3), GOLD, AU),
      part(cone(0.17, 1.3, 6).translate(q * 0.9, 5.1, -1.3), GOLD, AU),
      part(tube([V(q * 0.5, 4.3, -1.3), V(q * 1.2, 4.8, -1.3), V(q * 1.5, 5.6, -1.3), V(q * 1.1, 6.2, -1.3)], 0.09, 12), GOLD, AU),
    ]),
    part(cone(0.2, 1.7, 6).translate(0, 5.1, -1.3), GOLD, AU),
    part(oct(0.3).scale(1, 1.4, 0.6).translate(0, 4.25, -1.1), '#ff3a4a', { emis: 1.7, flat: true }),
  );
  k.add(merge(g), x, z, { ry, s });
  k.block(...off(x, z, ry, 0, -0.6 * s), 1.9 * s);
  k.lamp(...tri(off(x, z, ry, 0, 1.2 * s), 3), 7, [2.2, 0.6, 0.5], 0.05);
}
/** Empty armour standing guard. */
export function armour(k: Kit, x: number, z: number, ry: number) {
  k.inst(
    'armour',
    () =>
      merge([
        part(slab(0.95, 0.3, 0.95).translate(0, 0.12, 0), DARK, MA),
        ...[-1, 1].flatMap((q) => [
          part(cyl(0.13, 0.16, 0.9, 9).translate(q * 0.19, 0.72, 0), '#8a8e9c', AU),
          part(
            sph(0.25, 12, 9)
              .scale(1.1, 0.85, 1)
              .translate(q * 0.46, 1.86, 0),
            GOLD,
            AU,
          ),
          part(
            cyl(0.1, 0.12, 0.75, 9)
              .rotateX(-0.35)
              .translate(q * 0.47, 1.45, 0.13),
            '#8a8e9c',
            AU,
          ),
        ]),
        part(
          lathe(
            [
              [0.32, 0],
              [0.26, 0.24],
              [0.4, 0.6],
              [0.36, 0.84],
              [0.14, 0.92],
            ],
            14,
          )
            .scale(1, 1, 0.75)
            .translate(0, 1.1, 0),
          '#9296a6',
          AU,
        ),
        part(sph(0.21, 12, 10).scale(1, 1.2, 1.05).translate(0, 2.2, 0), '#9296a6', AU),
        part(box(0.3, 0.05, 0.1).translate(0, 2.22, 0.18), '#ff4a3a', { emis: 1.0 }),
        part(cone(0.07, 0.65, 6).rotateX(-0.6).translate(0, 2.6, -0.2), '#8a1f2a', CL),
        part(cyl(0.035, 0.035, 2.9, 6).translate(0.55, 1.6, 0.4), '#4a3424', PL),
        part(oct(0.2).scale(0.5, 2.0, 0.2).translate(0.55, 3.2, 0.4), '#b8bcc8', AU),
        part(tor(0.17, 0.05, 10, 3).rotateZ(-0.3).translate(0.62, 2.85, 0.4), '#b8bcc8', AU),
      ]),
    x,
    z,
    { ry },
  );
  k.block(x, z, 0.6);
}
/** Stretch of castle wall with a tall coloured window. */
export function glassWall(k: Kit, x: number, z: number, ry: number, hue = 0) {
  const C = '#4a4452',
    P = [
      ['#ff5a4a', '#ffb84a', '#8a4aff'],
      ['#4a9aff', '#6affd8', '#c86aff'],
      ['#ffb84a', '#ff6a8a', '#4ac8ff'],
    ][hue % 3],
    g: G[] = [
      part(slab(1.3, 5.4, 0.8, 3).translate(-1.85, 2.6, 0), C, { pat: PAT.BRICK }),
      part(slab(1.3, 4.6, 0.8, 3).translate(1.85, 2.2, 0), C, { pat: PAT.BRICK }),
      part(slab(2.5, 0.9, 0.8).translate(0, 0.35, 0), C, { pat: PAT.BRICK }),
      ...[-1, 1].map((q) => part(tube([V(q * 1.2, 3.3, 0), V(q * 1.05, 4.3, 0), V(q * 0.5, 5.1, 0), V(0, 5.5, 0)], 0.2, 10), DARK, MA)),
    ];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 9; j++) {
      const u = -0.9 + i * 0.6,
        v = 1.05 + j * 0.48,
        lim = v < 3.4 ? 1.2 : 1.2 * Math.sqrt(Math.max(0, 1 - ((v - 3.4) / 2.1) ** 2));
      if (Math.abs(u) > lim || k.R() < 0.1) continue;
      g.push(
        part(
          box(0.54, 0.42, 0.06)
            .rotateZ(((i + j) % 2 ? 1 : -1) * 0.06)
            .translate(u, v, 0),
          P[(i * 2 + j * 3 + (i ^ j)) % 3],
          { pat: PAT.WINDOW, emis: 0.95 },
        ),
      );
    }
  for (const u of [-0.6, 0, 0.6]) g.push(part(box(0.05, 4.2, 0.1).translate(u, 2.9, 0), '#1a1820', IR));
  k.add(merge(g), x, z, { ry });
  for (const q of [-1.6, 0, 1.6]) k.block(...off(x, z, ry, q, 0), 0.8);
  const c = new THREE.Color(P[0]);
  k.lamp(...tri(off(x, z, ry, 0, 2), 1.6), 5.5, [c.r * 1.6, c.g * 1.6, c.b * 1.6], 0.02);
}
/** A chandelier that came down, some of it still burning. */
export function chandelier(k: Kit, x: number, z: number, s = 1, y = 0.1) {
  const g: G[] = [];
  for (const [r, h] of [
    [1.7, 0.25],
    [1.0, 0.85],
  ] as const) {
    g.push(part(tor(r, 0.07, 28).rotateX(1.57).translate(0, h, 0), GOLD, AU));
    const n = r > 1.2 ? 12 : 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283,
        cx = Math.cos(a) * r,
        cz = Math.sin(a) * r;
      g.push(
        part(cyl(0.05, 0.05, 0.28, 7).translate(cx, h + 0.2, cz), '#e0d4b8'),
        part(cone(0.045, 0.17, 6).translate(cx, h + 0.42, cz), '#ffb84a', { emis: i % 3 ? 2.2 : 0 }),
      );
      if (i % 2)
        g.push(
          part(
            oct(0.09)
              .scale(1, 1.8, 1)
              .translate(cx, h - 0.17, cz),
            '#cfe6ff',
            { emis: 0.35, flat: true },
          ),
        );
      if (r > 1.2 && i % 3 === 0) g.push(part(tube([V(cx, h, cz), V(cx * 0.7, h + 0.5, cz * 0.7), V(0, 1.6, 0)], 0.035, 8, 5), GOLD, AU));
    }
  }
  g.push(
    part(
      lathe(
        [
          [0.02, 0],
          [0.22, 0.2],
          [0.12, 0.45],
          [0.2, 0.7],
          [0.03, 1.0],
        ],
        12,
      ).translate(0, 0.75, 0),
      GOLD,
      AU,
    ),
  );
  k.add(merge(g), x, z, { s, rz: y < 1 ? 0.16 : 0, y });
  if (y < 1) k.block(x, z, 1.6 * s);
  k.lamp(x, y + 1.2, z, 7, [2.4, 1.35, 0.5], 0.1);
}
/** Feast that nobody finished. */
export function feast(k: Kit, x: number, z: number, ry: number, L = 6.4) {
  const g: G[] = [
    part(box(L, 0.13, 1.5).translate(0, 0.95, 0), '#5a3a26', PL),
    part(box(L - 0.2, 0.03, 0.66).translate(0, 1.03, 0), '#8a1f2a', CL),
  ];
  for (const a of [-1, 0, 1])
    for (const b of [-1, 1]) g.push(part(box(0.18, 0.9, 0.18).translate(a * (L / 2 - 0.35), 0.45, b * 0.5), '#4a2e1e', PL));
  for (let i = 0; i < 9; i++) {
    const px = -L / 2 + 0.5 + i * ((L - 1) / 8),
      b = i % 2 ? 0.42 : -0.42;
    g.push(part(cyl(0.2, 0.14, 0.04, 14).translate(px, 1.05, b), GOLD, AU));
    if (i % 3 === 0)
      g.push(
        part(
          lathe(
            [
              [0.09, 0],
              [0.03, 0.05],
              [0.03, 0.16],
              [0.1, 0.22],
              [0.11, 0.34],
              [0.08, 0.3],
            ],
            10,
          ).translate(px + 0.2, 1.03, b * 0.5),
          GOLD,
          AU,
        ),
      );
    if (i % 3 === 1)
      g.push(
        part(roughen(sph(0.19, 10, 8), 0.3, 6, i).translate(px, 1.17, b), k.pick(['#8a5a2a', '#6a8a3a', '#a83a34']), { pat: PAT.HIDE }),
      );
    if (i % 2 === 0)
      for (const q of [-1, 1])
        if (k.R() < 0.75)
          g.push(
            part(box(0.55, 0.08, 0.5).translate(px, 0.55, q * 1.15), '#4a2e1e', PL),
            part(box(0.55, 0.95, 0.08).translate(px, 1.0, q * 1.4), '#5a3a26', PL),
            ...[-1, 1].map((e) => part(box(0.07, 0.55, 0.42).translate(px + e * 0.23, 0.27, q * 1.15), '#4a2e1e', PL)),
          );
  }
  k.add(merge(g), x, z, { ry });
  for (const q of [-2.4, -0.8, 0.8, 2.4]) k.block(...off(x, z, ry, q, 0), 1.0);
  for (const q of [-1.6, 1.6]) {
    const [a, b] = off(x, z, ry, q, 0);
    k.add(part(cone(0.05, 0.2, 6).translate(0, 1.35, 0), '#ffb84a', { emis: 2.4 }), a, b);
    k.add(part(cyl(0.05, 0.06, 0.24, 8).translate(0, 1.15, 0), '#e0d4b8'), a, b);
  }
  k.lamp(x, 1.8, z, 5.5, [2.0, 1.05, 0.38], 0.12);
}
/** Tall mirror that shows a room with somebody else in it. */
export function mirror(k: Kit, x: number, z: number, ry: number) {
  k.add(
    merge([
      part(slab(2.0, 0.35, 0.9).translate(0, 0.13, 0), DARK, MA),
      part(cyl(0.95, 0.95, 0.1, 26).rotateX(1.571).scale(1, 1.75, 1).translate(0, 2.05, 0), '#9ab4ff', {
        emis: 0.45,
        pat: PAT.VOID,
        metal: 0.6,
      }),
      part(tor(0.98, 0.12, 30).scale(1, 1.72, 1).translate(0, 2.05, 0), GOLD, AU),
      part(oct(0.26).translate(0, 3.9, 0), '#ff3a4a', { emis: 1.5, flat: true }),
      ...[-1, 1].map((q) => part(tube([V(q * 0.5, 0.35, 0), V(q * 1.2, 0.7, 0), V(q * 1.0, 1.4, 0)], 0.09, 9), GOLD, AU)),
    ]),
    x,
    z,
    { ry },
  );
  k.block(x, z, 0.95);
  k.lamp(...tri(off(x, z, ry, 0, 1), 1.8), 4.5, [0.7, 0.8, 2.0], 0.05);
}
export function candelabra(k: Kit, x: number, z: number) {
  k.inst(
    'cbra',
    () =>
      merge([
        part(
          lathe(
            [
              [0.32, 0],
              [0.12, 0.12],
              [0.05, 0.3],
              [0.05, 1.7],
              [0.1, 1.8],
            ],
            12,
          ),
          GOLD,
          AU,
        ),
        ...[-1, 0, 1].flatMap((q) => [
          ...(q ? [part(tube([V(0, 1.45, 0), V(q * 0.32, 1.4, 0), V(q * 0.42, 1.8, 0)], 0.035, 8, 6), GOLD, AU)] : []),
          part(cyl(0.05, 0.05, 0.3, 7).translate(q * 0.42, 1.98, 0), '#e0d4b8'),
          part(cone(0.05, 0.2, 6).translate(q * 0.42, 2.22, 0), '#ffb84a', { emis: 2.4 }),
        ]),
      ]),
    x,
    z,
    { ry: 0.785 } as Place,
  );
  k.block(x, z, 0.3);
  k.lamp(x, 2.1, z, 6, [2.3, 1.2, 0.42], 0.12);
}
