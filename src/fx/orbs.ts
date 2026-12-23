import * as THREE from 'three';
import { G, LAYER } from '../engine/globals';
import { orbMat } from '../engine/materials';

/** Round effects, see orbFrag. */
export const ORB = {
  /** A burning ball with a tail behind it. */
  FIRE: 0,
  /** Bound magic, threads inside a shell. */
  MAGIC: 1,
  /** A black hole with its ring. */
  VOID: 2,
  /** A dome standing on the ground. */
  DOME: 3,
  /** An explosion that turns to smoke. */
  BLAST: 4,
  /** A glowing stone in a coat of fire. */
  METEOR: 5,
  /** Ball lightning. */
  PLASMA: 6,
  /** A shell of force on its way out. */
  SHELL: 7,
  /** A spear of ice. */
  ICE: 8,
  /** Shadow that bursts open, black with a burning edge. */
  UMBRA: 9,
  /** A coat of flame around somebody, open in the middle. */
  COAT: 10,
  /** The same coat, of shadow. */
  SHROUD: 11,
} as const;

export interface OrbInit {
  kind: number;
  x: number;
  y: number;
  z: number;
  /** Radius in metres. */
  size: number;
  col: THREE.Color | [number, number, number];
  /** Seconds it lives. Shells and blasts play through once in that time. */
  life?: number;
  /** Strength, 1 is normal. */
  k?: number;
  /** Which way it flies. Fire trails behind, ice points forward. */
  dir?: { x: number; y?: number; z: number };
}
interface Orb {
  kind: number;
  p: THREE.Vector3;
  size: number;
  r: number;
  g: number;
  b: number;
  k: number;
  t: number;
  life: number;
  seed: number;
  rot: number;
  key?: object;
}
/** How long an orb that nobody holds any more takes to go out. */
const OUT = 0.07;

/** Balls of fire, holes, domes and explosions: one draw call for all of them. */
export class Orbs {
  mesh: THREE.Mesh;
  private os: Orb[] = [];
  private held = new Map<object, Orb>();
  private geo = new THREE.InstancedBufferGeometry();
  private at: THREE.InstancedBufferAttribute[];
  constructor(private cap: number) {
    const q = new THREE.PlaneGeometry(1, 1);
    this.geo.index = q.index;
    this.geo.attributes.position = q.attributes.position;
    this.at = ['iPos', 'iCol', 'iDat'].map((n) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
      a.setUsage(THREE.DynamicDrawUsage);
      this.geo.setAttribute(n, a);
      return a;
    });
    this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, orbMat());
    this.mesh.frustumCulled = false;
    this.mesh.layers.set(LAYER.FX);
    this.mesh.renderOrder = 8;
  }
  /** One that runs its course by itself. */
  add(o: OrbInit) {
    const n = {} as Orb;
    this.set(n, o);
    n.seed = Math.random();
    n.t = 0;
    n.life = o.life ?? 0.5;
    this.push(n);
  }
  /** One that lasts as long as somebody asks for it every frame, under the same key. */
  keep(key: object, o: OrbInit) {
    let n = this.held.get(key);
    if (!n) {
      n = { seed: Math.random(), key } as Orb;
      this.held.set(key, n);
      this.push(n);
    }
    this.set(n, o);
    n.t = 0;
    n.life = OUT;
  }
  private push(n: Orb) {
    if (this.os.length >= this.cap) this.forget(this.os.shift()!);
    this.os.push(n);
  }
  private forget(o: Orb) {
    if (o.key) this.held.delete(o.key);
  }
  private set(n: Orb, o: OrbInit) {
    n.kind = o.kind;
    (n.p ??= new THREE.Vector3()).set(o.x, o.y, o.z);
    n.size = o.size;
    if (Array.isArray(o.col)) [n.r, n.g, n.b] = o.col;
    else ({ r: n.r, g: n.g, b: n.b } = o.col);
    n.k = o.k ?? 1;
    if (o.dir) {
      const R = G.uBR.value,
        U = G.uBU.value,
        y = o.dir.y ?? 0;
      n.rot = Math.atan2(o.dir.x * U.x + y * U.y + o.dir.z * U.z, o.dir.x * R.x + y * R.y + o.dir.z * R.z);
    } else n.rot ??= 0;
  }
  update(dt: number) {
    const [P, C, D] = this.at.map((a) => a.array as Float32Array);
    let n = 0;
    this.os = this.os.filter((o) => {
      // What is held is asked for once a frame, so its first frame without a question is already a fading one.
      const u = o.t / o.life,
        on = u < 1;
      if (!on) {
        this.forget(o);
        return false;
      }
      // Shells and blasts change shape as they age. The rest just goes out.
      const i = n++ * 4,
        fade = o.key || o.kind === ORB.SHELL || o.kind === ORB.BLAST || o.kind === ORB.UMBRA ? 1 : 1 - u * u;
      P[i] = o.p.x;
      P[i + 1] = o.p.y;
      P[i + 2] = o.p.z;
      P[i + 3] = o.size * (0.5 + 0.5 * fade);
      C[i] = o.r;
      C[i + 1] = o.g;
      C[i + 2] = o.b;
      C[i + 3] = o.key ? 0.5 : u;
      D[i] = o.kind;
      D[i + 1] = o.seed;
      D[i + 2] = o.rot;
      D[i + 3] = o.k * (o.key ? 1 - u : fade);
      o.t += dt;
      return true;
    });
    this.geo.instanceCount = n;
    if (!n) return;
    for (const a of this.at) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * 4);
      a.needsUpdate = true;
    }
  }
  clear() {
    this.os.length = 0;
    this.held.clear();
    this.geo.instanceCount = 0;
  }
}
