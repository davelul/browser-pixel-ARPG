import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LAYER } from './globals';
import { boneMats, solidUniforms, type SolidU } from './materials';
import { merge } from './util';

const bake = (geos: THREE.BufferGeometry[]) =>
  merge(
    geos.map((g, i) => {
      const q = g.clone(),
        n = q.attributes.position.count;
      q.setAttribute('aBone', new THREE.BufferAttribute(new Float32Array(n).fill(i), 1));
      return q;
    }),
  );
/** Many rigid parts drawn in one call. Each part follows its own matrix. */
export class BoneMesh {
  mesh: THREE.Mesh;
  mats: THREE.Matrix4[] = [];
  index: Record<string, number> = {};
  mat: THREE.ShaderMaterial;
  geos: THREE.BufferGeometry[];
  names: string[];
  /** With a shared mesh, every monster of a kind draws from the same buffers. */
  constructor(
    parts: [string, THREE.BufferGeometry][],
    public u: SolidU = solidUniforms(),
    private shared?: THREE.BufferGeometry,
    coarse?: THREE.BufferGeometry,
  ) {
    this.names = parts.map((p) => p[0]);
    this.geos = parts.map((p) => p[1]);
    parts.forEach(([n], i) => {
      this.index[n] = i;
      this.mats.push(new THREE.Matrix4());
    });
    const { mat, dep } = boneMats(this.u, this.mats);
    this.mat = mat;
    const m = (this.mesh = new THREE.Mesh(shared ?? bake(this.geos), mat));
    m.castShadow = true;
    m.userData.depth = dep;
    m.frustumCulled = false;
    m.layers.set(LAYER.REFLECT);
    if (coarse) {
      // A rough stand-in is enough for the shadow
      const s = new THREE.Mesh(coarse, mat);
      s.castShadow = true;
      s.userData.depth = dep;
      s.frustumCulled = false;
      s.layers.set(LAYER.SHADOW);
      m.castShadow = false;
      m.add(s);
    } else m.layers.enable(LAYER.SHADOW);
  }
  /** Swap the geometry of some parts, for new equipment. */
  dress(parts: Record<string, THREE.BufferGeometry>) {
    for (const k in parts) this.geos[this.index[k]] = parts[k];
    this.mesh.geometry.dispose();
    this.mesh.geometry = bake(this.geos);
  }
  dispose() {
    if (!this.shared) this.mesh.geometry.dispose();
    this.mat.dispose();
    (this.mesh.userData.depth as THREE.Material).dispose();
  }
}

/** name, parent, offset, geometry */
export type Bone = [name: string, parent: string | null, x: number, y: number, z: number, geo?: THREE.BufferGeometry[]];
const EMPTY = new THREE.BufferGeometry();
for (const [n, k] of [
  ['position', 3],
  ['normal', 3],
  ['aCol', 3],
  ['aMat', 4],
] as const)
  EMPTY.setAttribute(n, new THREE.BufferAttribute(new Float32Array(3 * k), k));

/** Snap a mesh to a grid and drop what collapses. Points of different bones never merge. */
function coarsen(g: THREE.BufferGeometry, cell: number): THREE.BufferGeometry {
  const p = g.attributes.position,
    b = g.attributes.aBone,
    idx = g.index!,
    ids = new Map<string, number>(),
    sum: number[] = [],
    bone: number[] = [],
    to = new Uint32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      k = `${b.getX(i)},${Math.round(x / cell)},${Math.round(y / cell)},${Math.round(z / cell)}`;
    let j = ids.get(k);
    if (j === undefined) {
      ids.set(k, (j = bone.length));
      bone.push(b.getX(i));
      sum.push(0, 0, 0, 0);
    }
    sum[j * 4] += x;
    sum[j * 4 + 1] += y;
    sum[j * 4 + 2] += z;
    sum[j * 4 + 3]++;
    to[i] = j;
  }
  const tris: number[] = [],
    seen = new Set<string>();
  for (let i = 0; i < idx.count; i += 3) {
    const t = [to[idx.getX(i)], to[idx.getX(i + 1)], to[idx.getX(i + 2)]];
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
    const k = [...t].sort((q, r) => q - r).join();
    if (!seen.has(k)) tris.push(...t);
    seen.add(k);
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      bone.flatMap((_, j) => [0, 1, 2].map((a) => sum[j * 4 + a] / sum[j * 4 + 3])),
      3,
    ),
  );
  o.setAttribute('aBone', new THREE.Float32BufferAttribute(bone, 1));
  o.setIndex(tris);
  return o;
}
const shadowMesh = (g: THREE.BufferGeometry) => {
  let cell = 0.08,
    o = coarsen(g, cell);
  while (o.index!.count / 3 > 1300 && cell < 0.3) o = coarsen(g, (cell *= 1.3));
  return o;
};

export interface Mould {
  bones: Bone[];
  geos: [string, THREE.BufferGeometry][];
  mesh: THREE.BufferGeometry;
  /** Few triangles, for the shadow pass. */
  coarse: THREE.BufferGeometry;
  /** The same parts centred on themselves, biggest first, for when the monster falls apart. */
  shards: { i: number; g: THREE.BufferGeometry; c: THREE.Vector3; r: number }[];
}
const moulds = new Map<() => Bone[], Mould>();
const partsOf = (bones: Bone[]) => bones.map(([n, , , , , g]): [string, THREE.BufferGeometry] => [n, g?.length ? merge(g) : EMPTY]);
/** Sculpting takes a moment, so each kind of monster is made once and kept. */
export function mould(make: () => Bone[]): Mould {
  let m = moulds.get(make);
  if (!m) {
    const bones = make(),
      geos = partsOf(bones),
      mesh = mergeVertices(bake(geos.map((g) => g[1])), 1e-4),
      coarse = shadowMesh(mesh);
    const shards = geos
      .map(([, g], i) => {
        g.computeBoundingSphere();
        const { center: c, radius: r } = g.boundingSphere!;
        return {
          i,
          g: g.attributes.position.count > 30 ? g.clone().translate(-c.x, -c.y, -c.z) : g,
          c,
          r,
        };
      })
      .filter((o) => o.g.attributes.position.count > 30)
      .sort((p, q) => q.r - p.r);
    moulds.set(make, (m = { bones, geos, mesh, coarse, shards }));
  }
  return m;
}

/** A small skeleton for monsters and townsfolk: bones are plain Object3Ds that code can turn. */
export class Rig extends BoneMesh {
  b: Record<string, THREE.Object3D> = {};
  private top = new THREE.Object3D();
  private rest: Record<string, THREE.Vector3> = {};
  shards: Mould['shards'];
  /** A function is modelled once and shared by everything made from it. A plain list belongs to this rig alone. */
  constructor(make: (() => Bone[]) | Bone[], u?: SolidU) {
    const { bones, geos, mesh, coarse, shards }: Omit<Mould, 'mesh' | 'coarse'> & Partial<Pick<Mould, 'mesh' | 'coarse'>> =
      typeof make === 'function' ? mould(make) : { bones: make, geos: partsOf(make), shards: [] };
    super(geos, u, mesh, coarse);
    this.shards = shards;
    for (const [n, p, x, y, z] of bones) {
      const o = new THREE.Object3D();
      o.position.set(x, y, z);
      o.rotation.order = 'YXZ';
      this.b[n] = o;
      this.rest[n] = o.position.clone();
      (p ? this.b[p] : this.top).add(o);
    }
  }
  /** Back to the bind pose, ready for this frame's offsets. */
  zero() {
    for (const n in this.b) {
      const o = this.b[n];
      o.position.copy(this.rest[n]);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
    }
  }
  pose() {
    this.top.updateMatrixWorld(true);
    this.names.forEach((n, i) => this.mats[i].copy(this.b[n].matrixWorld));
  }
}
