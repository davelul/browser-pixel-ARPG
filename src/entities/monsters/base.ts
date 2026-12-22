import * as THREE from 'three';
import type { Rig, Bone } from '../../engine/rig';
import { clamp, part, PAT, roughen, type PartOpts } from '../../engine/util';

export type G = THREE.BufferGeometry;
/** What the pose code gets to know about the monster this frame. */
export interface Motion {
  t: number;
  walk: number;
  mv: number;
  /** 0 to 1 while drawing back, then snaps down as the blow falls. */
  wind: number;
  /** 1 at the moment of the blow, then settles. */
  hit: number;
  an: string;
  at: number;
  seed: number;
  air: number;
  /** Length of the wind-up in seconds. */
  wd: number;
  /** Numbers a monster shares with every screen, see Enemy.x. */
  x?: number[];
  /** Recoil from being struck, 1 fading to 0. Filled in by the body. */
  hurt?: number;
}
/**
 * Loose parts that trail behind the body: tails, rags, ears.
 * [bone, how late it follows (0 to 3), swing, sway when turning]. Negative swing for parts that point up.
 */
export type Spring = [bone: string, late: number, swing: number, sway?: number];
export interface Model {
  bones: () => Bone[];
  pose: (b: Rig['b'], m: Motion) => void;
  glow?: [number, number, number];
  cloth?: string;
  /** Light along the silhouette, so dark monsters stand out from dark ground. */
  rim?: [number, number, number];
  dot?: number;
  springs?: Spring[];
  /** Climbs out of the ground when it arrives, from this far down. */
  rise?: number;
}

export const S = Math.sin,
  C = Math.cos,
  TAU = Math.PI * 2;
export const cyl = (a: number, b: number, h: number, n = 10, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open),
  sph = (r: number, w = 14, h = 10, t0 = 0, t1 = Math.PI) => new THREE.SphereGeometry(r, w, h, 0, TAU, t0, t1),
  box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z),
  cone = (r: number, h: number, n = 6) => new THREE.ConeGeometry(r, h, n),
  tor = (r: number, t: number, n = 18, arc = TAU) => new THREE.TorusGeometry(r, t, 7, n, arc),
  oct = (r: number) => new THREE.OctahedronGeometry(r),
  rough = roughen;
export const BONE = '#e0d4b4',
  B: PartOpts = { pat: PAT.BONE },
  SK: PartOpts = { pat: PAT.SKIN },
  FU: PartOpts = { pat: PAT.FUR },
  SC: PartOpts = { pat: PAT.SCALE },
  RT: PartOpts = { pat: PAT.ROOT },
  EM: PartOpts = { pat: PAT.EMBER },
  IR: PartOpts = { pat: PAT.IRON, metal: 0.75 },
  AB: PartOpts = { pat: PAT.ABYSS },
  SH: PartOpts = { pat: PAT.SHROUD },
  CP: PartOpts = { pat: PAT.CAP, emis: 0.5 },
  MB: PartOpts = { pat: PAT.MEMBRANE },
  IC: PartOpts = { pat: PAT.RIME },
  SN: PartOpts = { pat: PAT.SNOW },
  WR: PartOpts = { pat: PAT.WRAP },
  GD: PartOpts = { pat: PAT.GILD, metal: 0.9 },
  FE: PartOpts = { pat: PAT.FEATHER },
  LT: PartOpts = { pat: PAT.STORM },
  STN: PartOpts = { pat: PAT.STATUE },
  M: PartOpts = { metal: 1 },
  CL: PartOpts = { pat: PAT.CLOTH },
  GL = (e = 1.5): PartOpts => ({ emis: e });
export const range = <T>(n: number, f: (i: number) => T | T[]) => Array.from({ length: n }, (_, i) => f(i)).flat() as T[];
export const list = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
export const sides = <T>(f: (s: number) => T | T[]) => [1, -1].flatMap((s) => f(s)) as T[];
export const LR = [
  ['L', 1],
  ['R', -1],
] as const;

/** Smooth tapered tube through points [x, y, z, radius]: horns, tails, claws, ropes. */
export function tube(pts: [number, number, number, number][], n = 7, seg = pts.length * 3): G {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))),
    P: number[] = [],
    I: number[] = [],
    f = c.computeFrenetFrames(seg, false),
    v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg,
      q = t * (pts.length - 1),
      k = Math.min(pts.length - 2, Math.floor(q)),
      r = pts[k][3] + (pts[k + 1][3] - pts[k][3]) * (q - k);
    c.getPoint(t, v);
    for (let j = 0; j < n; j++) {
      const a = (j / n) * TAU,
        x = C(a) * r,
        y = S(a) * r,
        N = f.normals[i],
        W = f.binormals[i];
      P.push(v.x + N.x * x + W.x * y, v.y + N.y * x + W.y * y, v.z + N.z * x + W.z * y);
    }
  }
  for (let i = 0; i < seg; i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j,
        b = i * n + ((j + 1) % n);
      I.push(a, b, a + n, b, b + n, a + n);
    }
  for (const [i, flip] of [
    [0, true],
    [seg, false],
  ] as const) {
    c.getPoint(i / seg, v);
    const o = P.length / 3;
    P.push(v.x, v.y, v.z);
    for (let j = 0; j < n; j++) {
      const a = i * n + j,
        b = i * n + ((j + 1) % n);
      if (flip) I.push(o, b, a);
      else I.push(o, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
/** Colour a piece from one end to the other along an axis. */
export function fade(g: G, axis: 'x' | 'y' | 'z', from: number, to: number, col: string, emis?: number) {
  const p = g.attributes.position,
    c = g.attributes.aCol,
    m = g.attributes.aMat,
    b = new THREE.Color(col),
    a = new THREE.Color(),
    get = { x: 'getX', y: 'getY', z: 'getZ' }[axis] as 'getX';
  for (let i = 0; i < p.count; i++) {
    const k = clamp((p[get](i) - from) / (to - from), 0, 1);
    a.fromBufferAttribute(c, i).lerp(b, k);
    c.setXYZ(i, a.r, a.g, a.b);
    if (emis !== undefined) m.setY(i, m.getY(i) + (emis - m.getY(i)) * k);
  }
  return g;
}
/** Flat shape with a bevel: shields, plates, blades. Drawn in x and y, thickness along z. */
export function plate(pts: [number, number][], depth: number, bevel = depth * 0.45): G {
  return new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
    curveSegments: 4,
  }).translate(0, 0, -depth / 2);
}
export const lathe = (pts: [number, number][], n = 20): G =>
  new THREE.LatheGeometry(
    pts.map(([x, y]) => new THREE.Vector2(x, y)),
    n,
  );
/** A ragged hanging strip of cloth that frays towards the end, and may shine there. */
export function rag(w: number, h: number, col: string, fray = 1, curve = 0.1, seed = 0, glow = 0): G {
  const nx = 6,
    ny = 7,
    g = new THREE.PlaneGeometry(w, h, nx, ny).translate(0, -h / 2, 0),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      k = -p.getY(i) / h,
      u = x / w;
    p.setXYZ(
      i,
      x * (1 + k * 0.25),
      p.getY(i) * (1 + S(u * 9 + seed * 3) * 0.12 * k),
      S(u * 6 + seed + k * 2) * curve * (0.3 + k) - u * u * curve * 2,
    );
  }
  g.computeVertexNormals();
  return fade(part(g, col, { ...SH, metal: glow }), 'y', 0, -h, col, fray);
}
/** Glowing eye deep in a dark socket. */
export const eye = (x: number, y: number, z: number, r: number, col: string, e = 2.6, socket = '#0c0810'): G[] => [
  part(
    sph(r * 1.75, 9, 7)
      .scale(1, 0.9, 0.55)
      .translate(x, y, z),
    socket,
  ),
  part(sph(r, 7, 6).translate(x * 0.97, y, z + r * 0.75), col, GL(e)),
];
/** A row of teeth along an arc in the xz plane, pointing down (or up when h is negative). */
export const teeth = (n: number, w: number, y: number, z: number, h: number, r = 0.014, col = '#f2ead2', deep = 0.4): G[] =>
  range(n, (i) => {
    const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0,
      k = 1 - Math.abs(S(i * 2.6)) * 0.35;
    return part(
      cone(r, Math.abs(h) * k, 4)
        .rotateX(h > 0 ? Math.PI : 0)
        .translate(u * w, y - (h * k) / 2, z - u * u * w * deep),
      col,
      B,
    );
  });

/** A humanoid gait: legs, counter-swinging arms, bobbing hips. */
export function gait(b: Rig['b'], m: Motion, stride: number, bob: number, knee = 1) {
  const p = m.walk * TAU,
    k = m.mv;
  b.legL.rotation.x = -S(p) * stride * k;
  b.legR.rotation.x = S(p) * stride * k;
  if (b.shinL) {
    b.shinL.rotation.x = knee * (Math.max(0, S(p + 2.1)) * stride * 1.5 * k + 0.08);
    b.shinR.rotation.x = knee * (Math.max(0, S(p + 2.1 + Math.PI)) * stride * 1.5 * k + 0.08);
  }
  // Weight drops onto the planted foot and rolls over it
  b.body.position.y += (Math.abs(C(p)) - 0.6) * bob * k;
  b.body.rotation.z += S(p) * bob * 0.55 * k;
  b.body.rotation.y += S(p) * bob * 0.9 * k;
}
