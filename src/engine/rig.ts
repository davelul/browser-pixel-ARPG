import * as THREE from 'three';
import { LAYER } from './globals';
import { boneMats, solidUniforms, type SolidU } from './materials';
import { merge } from './util';

/** Many rigid parts drawn in one call. Each part follows its own matrix. */
export class BoneMesh {
  mesh: THREE.Mesh;
  mats: THREE.Matrix4[] = [];
  index: Record<string, number> = {};
  mat: THREE.ShaderMaterial;
  geos: THREE.BufferGeometry[];
  names: string[];
  constructor(
    parts: [string, THREE.BufferGeometry][],
    public u: SolidU = solidUniforms(),
  ) {
    this.names = parts.map((p) => p[0]);
    this.geos = parts.map((p) => p[1]);
    parts.forEach(([n], i) => {
      this.index[n] = i;
      this.mats.push(new THREE.Matrix4());
    });
    const { mat, dep } = boneMats(this.u, this.mats);
    this.mat = mat;
    const m = (this.mesh = new THREE.Mesh(this.bake(), mat));
    m.castShadow = true;
    m.userData.depth = dep;
    m.frustumCulled = false;
    m.layers.set(LAYER.REFLECT);
    m.layers.enable(LAYER.SHADOW);
  }
  private bake() {
    return merge(
      this.geos.map((g, i) => {
        const q = g.clone(),
          n = q.attributes.position.count;
        q.setAttribute('aBone', new THREE.BufferAttribute(new Float32Array(n).fill(i), 1));
        return q;
      }),
    );
  }
  /** Swap the geometry of some parts, for new equipment. */
  dress(parts: Record<string, THREE.BufferGeometry>) {
    for (const k in parts) this.geos[this.index[k]] = parts[k];
    this.mesh.geometry.dispose();
    this.mesh.geometry = this.bake();
  }
  dispose() {
    this.mesh.geometry.dispose();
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

/** A small skeleton for monsters: bones are plain Object3Ds that code can turn. */
export class Rig extends BoneMesh {
  b: Record<string, THREE.Object3D> = {};
  private top = new THREE.Object3D();
  private rest: Record<string, THREE.Vector3> = {};
  constructor(bones: Bone[], u?: SolidU) {
    super(
      bones.map(([n, , , , , g]) => [n, g?.length ? merge(g) : EMPTY]),
      u,
    );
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
