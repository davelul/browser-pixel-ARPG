import * as THREE from 'three';
import { merge, part, PAT, roughen, type PartOpts } from '../engine/util';

/** Colours baked into a piece of gear. `v` picks the silhouette. */
export interface Look {
  v: number;
  metal: string;
  trim: string;
  cloth: string;
  glow: string;
  uniq?: string;
  rar: number;
}
export type Cls = 'knight' | 'mage';
type G = THREE.BufferGeometry;
const cyl = (a: number, b: number, h: number, n = 10) => new THREE.CylinderGeometry(a, b, h, n, 1);
const sph = (r: number, w = 12, h = 8, t0 = 0, t1 = Math.PI) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, t0, t1);
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const cone = (r: number, h: number, n = 6) => new THREE.ConeGeometry(r, h, n);
const lathe = (p: [number, number][], n = 14) =>
  new THREE.LatheGeometry(
    p.map(([x, y]) => new THREE.Vector2(x, y)),
    n,
  );
const tor = (r: number, t: number, n = 14) => new THREE.TorusGeometry(r, t, 5, n);
const M: PartOpts = { metal: 1 },
  C: PartOpts = { pat: PAT.CLOTH },
  H: PartOpts = { pat: PAT.HIDE },
  P: PartOpts = { pat: PAT.PLANK };
const dark = (c: string, k = 0.6) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const LE = '#5a3823',
  SKIN = '#e0a883',
  DK = '#2a313d';
/** Glowing gem that every rarity above common gets. */
const gem = (g: G, L: Look, e = 1.5) => part(g, L.rar ? L.glow : dark(L.trim), L.rar ? { emis: e } : M);
const spikes = (n: number, r: number, h: number, w: number, y: number, col: string, o = M, tilt = 0.25) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 6.283;
    return part(cone(w, h, 4).rotateZ(-tilt).translate(r, y, 0).rotateY(a), col, o);
  });

// ------------------------------------------------------------------ weapons
/** Extruded blade from half-width samples, so every sword gets its own outline. */
function blade(pts: [number, number][], col: string, o: PartOpts, d = 0.022, y0 = 0.1) {
  const s = new THREE.Shape([
    ...pts.map(([w, y]) => new THREE.Vector2(w, y)),
    ...[...pts].reverse().map(([w, y]) => new THREE.Vector2(-w, y)),
  ]);
  return part(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, y0, -d / 2), col, o);
}
function sword(L: Look): G {
  const S: PartOpts = { metal: 0.85 },
    g: G[] = [],
    hilt = (w: number, up = 0) => {
      g.push(
        part(box(w, 0.055, 0.07).translate(0, 0.08, 0), L.trim, M),
        part(cyl(0.026, 0.026, 0.24, 6).translate(0, -0.05, 0), LE),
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
      part(new THREE.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: false }).translate(0, 0.1, -0.012), '#dff2ff', S),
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
  } else if (L.v === 0) {
    hilt(0.24);
    g.push(
      blade(
        [
          [0.055, 0],
          [0.055, 0.66],
          [0, 0.82],
        ],
        L.metal,
        S,
      ),
    );
    if (L.rar) core(0.5);
  } else if (L.v === 1) {
    hilt(0.32);
    g.push(
      blade(
        [
          [0.062, 0],
          [0.05, 0.96],
          [0, 1.12],
        ],
        L.metal,
        S,
      ),
    );
    core(0.8);
  } else if (L.v === 2) {
    hilt(0.38, 0.5);
    g.push(
      blade(
        [
          [0.05, 0],
          [0.08, 0.1],
          [0.055, 0.2],
          [0.05, 0.98],
          [0, 1.18],
        ],
        L.metal,
        S,
      ),
    );
    core(0.85);
  } else if (L.v === 3) {
    hilt(0.42);
    g.push(
      blade(
        [
          [0.11, 0],
          [0.105, 0.86],
          [0.14, 0.92],
          [0, 1.12],
        ],
        L.metal,
        S,
        0.034,
      ),
    );
    core(0.72, 0.045);
  } else {
    hilt(0.36, -0.5);
    g.push(
      blade(
        [
          [0.09, 0],
          [0.06, 0.3],
          [0.09, 0.42],
          [0.06, 0.55],
          [0.055, 0.95],
          [0, 1.2],
        ],
        L.metal,
        S,
      ),
    );
    core(0.92, 0.022);
    for (let i = 0; i < 4; i++)
      g.push(
        part(
          box(0.09, 0.03, 0.036)
            .rotateZ(0.6)
            .translate(0, 0.3 + i * 0.2, 0),
          L.glow,
          { emis: 1.8 },
        ),
      );
  }
  return merge(g);
}
function staff(L: Look): G {
  const g: G[] = [],
    top = 0.62,
    W = L.v >= 2 ? L.metal : '#6b4a2c',
    wo: PartOpts = L.v >= 2 ? M : P,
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
  } else if (L.v === 0) {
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
    orb(0.06, top + 0.14);
  } else if (L.v === 1) {
    pole();
    orb(0.13, top + 0.16);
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
  } else if (L.v === 2) {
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
    orb(0.085, top + 0.19);
  } else if (L.v === 3) {
    pole();
    for (const s of [-1, 0, 1]) g.push(part(cone(0.035, s ? 0.34 : 0.5, 4).translate(s * 0.13, top + (s ? 0.2 : 0.32), 0), L.trim, M));
    g.push(part(box(0.34, 0.05, 0.05).translate(0, top + 0.05, 0), L.metal, M));
    orb(0.07, top + 0.06);
  } else {
    pole();
    g.push(part(new THREE.TorusGeometry(0.2, 0.035, 5, 14, 4.4).rotateZ(-0.6).translate(0, top + 0.2, 0), L.trim, M));
    orb(0.1, top + 0.2);
    for (let i = 0; i < 4; i++) g.push(part(box(0.07, 0.03, 0.07).translate(0, -0.6 + i * 0.13, 0), L.glow, { emis: 1.6 }));
  }
  return merge(g);
}

// ------------------------------------------------------------------ head
function eyes(g: G[], col: string, y = 0.145, z = 0.185, w = 0.05) {
  g.push(part(box(0.2, 0.036, 0.08).translate(0, y, z - 0.04), '#06080c'));
  for (const s of [-1, 1]) g.push(part(box(0.055, 0.024, 0.03).translate(s * w, y, z), col, { emis: 1.7 }));
}
function helm(L: Look): G {
  const g: G[] = [],
    base = (c = L.metal, o = M) => {
      g.push(
        part(sph(0.175, 16, 10).scale(0.95, 1.12, 1.04).translate(0, 0.15, 0), c, o),
        part(cyl(0.165, 0.135, 0.17, 14).translate(0, 0.05, 0.005), dark(c, 0.7), o),
      );
    },
    band = () => g.push(part(tor(0.176, 0.016, 18).rotateX(1.571).translate(0, 0.19, 0), L.trim, M)),
    nose = () => g.push(part(box(0.034, 0.2, 0.05).translate(0, 0.08, 0.17), L.trim, M));
  const eye = L.rar ? L.glow : '#7fe6ff';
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
  } else if (L.v === 0) {
    g.push(
      part(sph(0.15, 12, 9).translate(0, 0.13, 0.015), SKIN),
      part(sph(0.178, 14, 9, 0, 2.0).scale(0.98, 1.1, 1.05).translate(0, 0.15, -0.015), LE, H),
      part(box(0.24, 0.05, 0.05).translate(0, 0.2, 0.15), dark(LE), H),
    );
    for (const s of [-1, 1]) g.push(part(box(0.034, 0.045, 0.02).translate(s * 0.055, 0.135, 0.165), '#1a1418'));
  } else if (L.v === 1) {
    base();
    eyes(g, eye);
    band();
    g.push(
      part(cone(0.06, 0.1, 8).translate(0, 0.38, 0), L.trim, M),
      part(cyl(0.25, 0.24, 0.03, 16).translate(0, 0.2, 0), dark(L.metal, 0.8), M),
    );
  } else if (L.v === 3) {
    base();
    eyes(g, eye);
    nose();
    band();
    g.push(...spikes(7, 0.17, 0.17, 0.034, 0.3, L.trim, M, 0.12));
    for (let i = 0; i < 3; i++) g.push(gem(new THREE.OctahedronGeometry(0.03).translate((i - 1) * 0.09, 0.2, 0.18), L));
  } else if (L.v === 4) {
    base();
    eyes(g, eye);
    band();
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        g.push(
          part(
            cone(0.05 - i * 0.013, 0.15, 6)
              .rotateZ(-s * (1.1 - i * 0.45))
              .translate(s * (0.2 + i * 0.05), 0.24 + i * 0.075, 0),
            '#d8ccae',
            { pat: PAT.BONE },
          ),
        );
  } else {
    base();
    eyes(g, eye);
    nose();
    band();
    g.push(part(box(0.03, 0.08, 0.3).translate(0, 0.33, -0.02), L.trim, M));
  }
  return merge(g);
}
function hat(L: Look): G {
  const g: G[] = [],
    face = (beard = L.v % 2 === 1) => {
      g.push(part(sph(0.145, 14, 10).scale(0.95, 1.08, 1).translate(0, 0.12, 0.01), SKIN));
      for (const s of [-1, 1])
        g.push(
          part(box(0.034, 0.04, 0.02).translate(s * 0.055, 0.13, 0.15), L.rar > 1 ? L.glow : '#2a3a6a', L.rar > 1 ? { emis: 1.6 } : {}),
        );
      g.push(part(cone(0.03, 0.06, 4).rotateX(1.4).translate(0, 0.095, 0.165), dark(SKIN, 0.9)));
      if (beard)
        g.push(
          part(
            cone(0.105, 0.34, 9)
              .rotateX(Math.PI - 0.12)
              .translate(0, -0.09, 0.1),
            '#e6e2da',
            C,
          ),
        );
      else
        g.push(
          part(sph(0.165, 12, 8, 0, 1.9).translate(0, 0.14, -0.03), '#7a3a22', H),
          part(box(0.24, 0.26, 0.08).translate(0, 0.02, -0.12), '#7a3a22', H),
        );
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
    face(false);
    g.push(
      part(sph(0.4, 20, 8, 0, 1.6).scale(1, 0.85, 1).translate(0, 0.2, 0), '#a03a8a', { pat: PAT.FUNGUS, emis: 0.9 }),
      part(cyl(0.39, 0.16, 0.06, 20).translate(0, 0.18, 0), '#e58bff', { emis: 0.6 }),
    );
  } else if (L.uniq === 'berserk') {
    face(true);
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
  } else if (L.v === 0) {
    face(false);
    g.push(
      part(sph(0.205, 14, 9, 0, 2.1).scale(1, 1.12, 1.08).translate(0, 0.14, -0.035), L.cloth, C),
      part(cone(0.09, 0.2, 8).rotateX(-1.0).translate(0, 0.27, -0.19), L.cloth, C),
    );
  } else if (L.v === 1) {
    face();
    pointy(0.52, 0.3);
  } else if (L.v === 2) {
    face();
    pointy(0.42, 0.39, 0.3);
  } else if (L.v === 3) {
    face();
    g.push(
      part(tor(0.165, 0.02, 16).rotateX(1.5).translate(0, 0.22, 0), L.trim, M),
      gem(new THREE.OctahedronGeometry(0.05).scale(0.8, 1.5, 0.8).translate(0, 0.27, 0.16), L, 2),
    );
    for (const s of [-1, 1])
      g.push(
        part(
          cone(0.03, 0.22, 5)
            .rotateZ(-s * 0.35)
            .translate(s * 0.15, 0.32, 0.03),
          L.trim,
          M,
        ),
      );
  } else {
    face();
    pointy(0.6, 0.28, 0.1);
    g.push(part(new THREE.TorusGeometry(0.26, 0.018, 5, 22).translate(0, 0.42, -0.14), L.glow, { emis: 1.4 }));
  }
  return merge(g);
}

// ------------------------------------------------------------------ body
function chest(L: Look, cls: Cls) {
  const g: G[] = [],
    h: G[] = [],
    pad: G[] = [],
    mage = cls === 'mage';
  if (mage) {
    const c = L.cloth,
      d = dark(c, 0.65);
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
        C,
      ),
      part(box(0.06, 0.42, 0.03).rotateX(0.05).translate(0, 0.24, 0.165), L.trim, { ...C, metal: 0.4 }),
      part(tor(0.12, 0.035, 14).rotateX(1.571).translate(0, 0.49, 0), d, C),
      gem(new THREE.OctahedronGeometry(0.05).translate(0, 0.42, 0.18), L),
    );
    h.push(
      part(
        lathe(
          [
            [0.17, 0.08],
            [0.18, 0.0],
            [0.26, -0.22],
            [0.345, -0.48],
            [0.4, -0.76],
          ],
          18,
        ),
        c,
        C,
      ),
      part(
        lathe(
          [
            [0.4, -0.69],
            [0.415, -0.76],
            [0.39, -0.77],
          ],
          18,
        ),
        L.trim,
        { ...C, metal: 0.4 },
      ),
      part(cyl(0.186, 0.19, 0.08, 14).scale(1, 1, 0.92).translate(0, 0.03, 0), LE, H),
      part(box(0.09, 0.09, 0.04).translate(0, 0.03, 0.175), L.trim, M),
      part(box(0.14, 0.5, 0.02).rotateX(-0.27).translate(0, -0.25, 0.3), d, C),
      part(cyl(0.05, 0.06, 0.14, 7).translate(0.21, -0.04, 0.05), LE, H),
      part(box(0.1, 0.13, 0.05).translate(-0.2, -0.05, 0.08), '#8a2f3a', H),
    );
    pad.push(part(sph(0.115, 10, 6, 0, 1.8).scale(1.1, 0.8, 1.1), L.v > 1 ? L.metal : c, L.v > 1 ? M : C));
    if (L.v >= 2) pad.push(part(tor(0.12, 0.016, 12).rotateX(1.571), L.trim, M));
    if (L.v >= 3) pad.push(gem(cone(0.045, 0.22, 5).translate(0, 0.14, 0), L));
    if (L.v === 1)
      for (let i = 0; i < 6; i++)
        pad.push(
          part(
            cone(0.04, 0.12, 4)
              .rotateX(2.6)
              .translate(Math.cos(i) * 0.09, -0.02, Math.sin(i) * 0.09),
            '#d8d0c0',
            H,
          ),
        );
  } else {
    const leather = L.v === 0,
      m = leather ? LE : L.metal,
      o = leather ? H : M,
      d = dark(m, 0.7);
    g.push(
      part(
        lathe(
          [
            [0.17, 0],
            [0.2, 0.1],
            [0.255, 0.24],
            [0.27, 0.36],
            [0.22, 0.47],
            [0.1, 0.53],
          ],
          16,
        ).scale(1, 1, 0.8),
        m,
        o,
      ),
      part(cyl(0.2, 0.18, 0.06, 14).scale(1, 1, 0.82).translate(0, 0.03, 0), DK),
      part(tor(0.115, 0.032, 14).rotateX(1.571).translate(0, 0.51, 0), leather ? dark(LE) : L.trim, o),
    );
    if (!leather)
      g.push(
        part(box(0.045, 0.34, 0.03).rotateX(0.06).translate(0, 0.24, 0.205), L.trim, M),
        gem(new THREE.OctahedronGeometry(0.06).scale(1, 1.2, 0.6).translate(0, 0.36, 0.235), L),
      );
    else
      for (const s of [-1, 1])
        g.push(
          part(
            box(0.05, 0.5, 0.42)
              .rotateZ(s * 0.5)
              .translate(0, 0.27, 0),
            dark(LE, 0.7),
            H,
          ),
        );
    if (L.v === 1)
      for (let i = 0; i < 4; i++)
        g.push(
          part(
            tor(0.235 + (i === 1 || i === 2 ? 0.02 : 0), 0.012, 18)
              .rotateX(1.571)
              .scale(1, 1, 0.8)
              .translate(0, 0.12 + i * 0.09, 0),
            d,
            M,
          ),
        );
    if (L.v === 3) {
      g.push(
        part(
          roughen(tor(0.2, 0.075, 16).rotateX(1.571), 0.4, 9, 2)
            .scale(1, 0.8, 0.85)
            .translate(0, 0.47, 0),
          '#8a7a64',
          H,
        ),
      );
      g.push(...spikes(3, 0.24, 0.1, 0.03, 0.2, L.trim));
    }
    h.push(
      part(
        lathe([
          [0.17, 0.08],
          [0.2, 0.02],
          [0.24, -0.08],
          [0.27, -0.2],
        ]).scale(1.05, 1, 0.85),
        d,
        o,
      ),
      part(
        lathe([
          [0.275, -0.19],
          [0.285, -0.225],
          [0.27, -0.23],
        ]).scale(1.05, 1, 0.85),
        leather ? dark(LE) : L.trim,
        o,
      ),
      part(cyl(0.19, 0.2, 0.09, 12).scale(1.06, 1, 0.86).translate(0, 0.05, 0), LE),
      part(box(0.1, 0.1, 0.05).translate(0, 0.05, 0.17), L.trim, M),
      part(box(0.2, 0.36, 0.025).rotateX(-0.12).translate(0, -0.16, 0.235), L.cloth, C),
      part(box(0.2, 0.03, 0.03).rotateX(-0.12).translate(0, -0.335, 0.257), L.trim, M),
      part(box(0.2, 0.32, 0.025).rotateX(0.14).translate(0, -0.14, -0.23), dark(L.cloth), C),
    );
    const s = leather ? 0.8 : L.v === 3 ? 1.22 : 1;
    pad.push(
      part(sph(0.165, 12, 6, 0, 1.75).scale(1.08, 0.95, 1.08), m, o),
      part(tor(0.172, 0.018, 14).rotateX(1.571).translate(0, -0.02, 0), leather ? dark(LE) : L.trim, o),
      part(sph(0.14, 10, 5, 0.9, 1.1).translate(0, -0.08, 0), d, o),
    );
    if (L.v === 3) pad.push(part(cone(0.05, 0.24, 5).translate(0, 0.18, 0), L.trim, M));
    if (L.uniq) pad.push(part(cone(0.06, 0.3, 5).translate(0, 0.2, 0), L.glow, { emis: 1.2 }));
    pad.forEach((q) => q.scale(s, s, s));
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
  return { torso: merge(g), hips: merge(h), pad: merge(pad) };
}
function gloves(L: Look, cls: Cls) {
  const robe = cls === 'mage',
    m = L.v === 0 ? LE : L.metal,
    o = L.v === 0 ? H : M,
    f: G[] = [],
    h: G[] = [part(box(0.11, 0.12, 0.12), robe ? SKIN : L.v === 0 ? dark(LE) : DK)];
  if (robe)
    f.push(
      part(cyl(0.06, 0.12, 0.27, 10).translate(0, -0.14, 0), L.cloth, C),
      part(cyl(0.122, 0.124, 0.04, 10).translate(0, -0.27, 0), L.trim, { ...C, metal: 0.4 }),
    );
  else
    f.push(
      part(cyl(0.066, 0.082, 0.24, 9).translate(0, -0.15, 0), m, o),
      part(sph(0.078, 8, 6), dark(m, 0.7), o),
      part(cyl(0.092, 0.08, 0.05, 9).translate(0, -0.045, 0), L.trim, M),
    );
  if (L.v === 2)
    for (let i = 0; i < 3; i++)
      h.push(
        part(
          cone(0.02, 0.13, 4)
            .rotateX(1.4)
            .translate((i - 1) * 0.04, 0.03, 0.1),
          L.trim,
          M,
        ),
      );
  if (L.rar > 1) f.push(gem(new THREE.OctahedronGeometry(0.035).translate(0, -0.12, 0.1), L));
  if (L.uniq === 'grip') {
    f.push(part(cyl(0.085, 0.095, 0.22, 7).translate(0, -0.15, 0), '#d8ccae', { pat: PAT.BONE }));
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
    f.push(
      part(tor(0.1, 0.02, 10).rotateX(1.571).translate(0, -0.2, 0), '#b01a2a', { emis: 0.8 }),
      part(tor(0.09, 0.02, 10).rotateX(1.571).translate(0, -0.1, 0), '#2a2a30', M),
    );
  return { fa: merge(f), hand: merge(h) };
}
function boots(L: Look, cls: Cls) {
  const m = L.v === 0 ? LE : L.metal,
    o = L.v === 0 ? H : M,
    d = dark(m, 0.7),
    s: G[] = [
      part(cyl(0.082, 0.07, 0.38, 9).translate(0, -0.2, 0), m, o),
      part(sph(0.092, 9, 6).scale(1, 1.05, 1.1).translate(0, 0, 0.015), L.trim, M),
    ],
    f: G[] = [
      part(box(0.135, 0.1, 0.29).translate(0, 0.05, 0.05), d, o),
      part(box(0.12, 0.07, 0.1).translate(0, 0.045, 0.2), m, o),
      part(box(0.14, 0.03, 0.31).translate(0, 0.012, 0.05), '#15181f'),
    ];
  if (L.v === 2) s.push(part(roughen(cyl(0.11, 0.1, 0.08, 9), 0.3, 9, 1).translate(0, -0.03, 0), '#8a7a64', H));
  if (L.uniq === 'ember')
    f.push(
      part(box(0.145, 0.03, 0.3).translate(0, 0.0, 0.05), '#ff6a1a', { emis: 2.2 }),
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
  return {
    shin: merge(s),
    foot: merge(f),
    thigh: merge([
      part(cyl(0.1, 0.082, 0.42, 9).translate(0, -0.2, 0), cls === 'mage' ? '#3a3040' : DK),
      part(cyl(0.112, 0.094, 0.24, 9).translate(0, -0.18, 0.012), d, o),
    ]),
  };
}

export type Gear = Record<'sword' | 'helm' | 'chest' | 'gloves' | 'boots', Look>;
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
] as const;
const none = part(new THREE.BoxGeometry(0.001, 0.001, 0.001), '#000000');
export const hasPlume = (L: Look, cls: Cls) => cls === 'knight' && !L.uniq && L.v === 2;

export function buildGear(cls: Cls, g: Gear): Record<(typeof HERO_PARTS)[number], G> {
  const c = chest(g.chest, cls),
    gl = gloves({ ...g.gloves, cloth: g.chest.cloth, trim: g.gloves.rar ? g.gloves.trim : g.chest.trim }, cls),
    b = boots(g.boots, cls),
    ua = part(cyl(0.07, 0.062, 0.3, 8).translate(0, -0.14, 0), cls === 'mage' ? g.chest.cloth : DK, cls === 'mage' ? C : {}),
    pl = hasPlume(g.helm, cls);
  const out = {
    hips: c.hips,
    torso: c.torso,
    head: cls === 'mage' ? hat(g.helm) : helm(g.helm),
    pL: c.pad,
    pR: c.pad,
    uaL: ua,
    uaR: ua,
    faL: gl.fa,
    faR: gl.fa,
    hL: gl.hand,
    hR: gl.hand,
    thL: b.thigh,
    thR: b.thigh,
    shL: b.shin,
    shR: b.shin,
    ftL: b.foot,
    ftR: b.foot,
    sword: cls === 'mage' ? staff(g.sword) : sword(g.sword),
  } as Record<(typeof HERO_PARTS)[number], G>;
  for (let i = 0; i < 6; i++)
    out[`pl${i as 0}`] = pl ? part(sph(0.075 - i * 0.007, 7, 5).scale(0.6, 1, 1), i % 2 ? g.helm.cloth : dark(g.helm.cloth, 0.75)) : none;
  return out;
}
/** One piece on its own, for loot on the ground and for icons. */
export function pieceGeo(slot: string, L: Look, cls: Cls): G {
  const at = (g: G, x: number, y: number, z: number, s = 1) => g.clone().scale(s, s, s).translate(x, y, z);
  if (slot === 'sword') return (cls === 'mage' ? staff(L) : sword(L)).translate(0, cls === 'mage' ? 0.1 : -0.5, 0);
  if (slot === 'helm') return at(cls === 'mage' ? hat(L) : helm(L), 0, -0.18, 0, 1.25);
  if (slot === 'chest') {
    const c = chest(L, cls);
    return merge([
      at(c.torso, 0, -0.25, 0),
      at(c.pad, 0.29, 0.17, 0),
      at(c.pad, -0.29, 0.17, 0),
      ...(cls === 'mage' ? [at(c.hips, 0, -0.31, 0)] : []),
    ]);
  }
  if (slot === 'gloves') {
    const q = gloves(L, cls),
      a = merge([at(q.fa, 0, 0.16, 0), at(q.hand, 0, -0.16, 0)]);
    return merge([at(a, 0.15, 0, 0, 1.2), at(a, -0.15, 0, 0.05, 1.2)]);
  }
  if (slot === 'boots') {
    const q = boots(L, cls),
      a = merge([at(q.shin, 0, 0.26, 0), at(q.foot, 0, -0.2, 0)]);
    return merge([at(a, 0.14, 0, 0, 1.1), at(a, -0.14, 0, 0.06, 1.1)]);
  }
  return merge([
    part(tor(0.17, 0.02, 18), L.trim, M),
    gem(new THREE.OctahedronGeometry(0.1).scale(0.8, 1.2, 0.6).translate(0, -0.2, 0), { ...L, rar: L.rar || 1 }),
    part(tor(0.09, 0.018, 12).translate(0, -0.2, 0), L.metal, M),
    ...(L.uniq ? spikes(5, 0.12, 0.09, 0.025, 0, L.glow, { emis: 1.5 }).map((q) => q.rotateX(1.571).translate(0, -0.2, 0)) : []),
  ]);
}
