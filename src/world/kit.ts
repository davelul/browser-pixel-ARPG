import * as THREE from 'three';
import { LAYER, WATER_Y, WORLD } from '../engine/globals';
import { depthMat, grassMat, leafDepthMat, leafMat, solidMat, solidUniforms } from '../engine/materials';
import { merge, part, PAT, roughen, seeded, vnoise, type PartOpts } from '../engine/util';
import { edgeAt, heightAt, mapSize, paveAt, trailAt, waterDepth } from './terrain';

/** Round obstacles use r. Boxes use half extents and a heading. */
export interface Obstacle {
  x: number;
  z: number;
  r: number;
  w?: number;
  d?: number;
  a?: number;
}
export interface Lamp {
  pos: THREE.Vector3;
  r: number;
  col: THREE.Vector3;
  flick: number;
}
export interface Place {
  ry?: number;
  s?: number;
  y?: number;
  rx?: number;
  rz?: number;
  /** Extra stretch upwards, for instanced pieces. */
  sy?: number;
}

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const CHUNK = 14,
  chunkOf = (x: number, z: number) => `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;
const up = V(0, 1, 0);

let leafTex: THREE.Texture | null = null;
function leafTexture() {
  if (leafTex) return leafTex;
  const n = 256,
    c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d')!,
    R = seeded(7);
  x.scale(n / 40, n / 40);
  for (let i = 0; i < 17; i++) {
    const a = R() * 6.28,
      r = R() * 13,
      l = Math.floor(80 + R() * 175),
      rgb = (k: number) => `rgb(${(l * k) | 0},${(l * k) | 0},${(l * k) | 0})`;
    x.save();
    x.translate(20 + Math.cos(a) * r, 20 + Math.sin(a) * r);
    x.rotate(R() * 6.28);
    x.fillStyle = rgb(1);
    x.beginPath();
    x.moveTo(-5.4, 0);
    x.quadraticCurveTo(0, -4, 5.4, 0);
    x.quadraticCurveTo(0, 4, -5.4, 0);
    x.fill();
    x.fillStyle = rgb(0.72);
    x.beginPath();
    x.moveTo(-5.4, 0);
    x.quadraticCurveTo(0, 4, 5.4, 0);
    x.fill();
    x.strokeStyle = rgb(0.5);
    x.lineWidth = 0.55;
    x.beginPath();
    x.moveTo(-5, 0);
    x.lineTo(4.6, 0);
    for (const k of [-3, -1, 1, 3]) {
      x.moveTo(k + 0.9, -1.5 + Math.abs(k) * 0.25);
      x.lineTo(k - 0.4, 0);
      x.lineTo(k + 0.9, 1.5 - Math.abs(k) * 0.25);
    }
    x.stroke();
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return (leafTex = t);
}

export class Leaves {
  /** Set for foliage above the camera: it only throws shade. */
  overhead = false;
  private cells = new Map<string, { pos: number[]; nrm: number[]; col: number[] }>();
  constructor(private R: () => number) {}
  blob(c: THREE.Vector3, r: number, n: number, size: number, col: string, flatY = 0.75) {
    const base = new THREE.Color(col),
      R = this.R,
      k = chunkOf(c.x, c.z);
    let b = this.cells.get(k);
    if (!b) this.cells.set(k, (b = { pos: [], nrm: [], col: [] }));
    for (let i = 0; i < n; i++) {
      const u = R() * 2 - 1,
        a = R() * 6.283,
        s = Math.sqrt(1 - u * u),
        d = V(s * Math.cos(a), u, s * Math.sin(a)),
        q = r * (0.72 + 0.32 * R()),
        v = 0.8 + R() * 0.4;
      b.pos.push(c.x + d.x * q, c.y + d.y * q * flatY, c.z + d.z * q, size * (0.75 + R() * 0.5));
      b.nrm.push(d.x, d.y, d.z, R());
      b.col.push(base.r * v, base.g * v, base.b * (0.8 + R() * 0.4));
    }
  }
  build(group: THREE.Group) {
    if (!this.cells.size) return;
    const tex = leafTexture(),
      mat = leafMat(tex),
      dep = leafDepthMat(tex),
      q = new THREE.PlaneGeometry(1, 1);
    for (const c of this.cells.values()) {
      const g = new THREE.InstancedBufferGeometry();
      g.index = q.index;
      g.attributes.position = q.attributes.position;
      g.attributes.uv = q.attributes.uv;
      g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(c.pos), 4));
      g.setAttribute('iNrm', new THREE.InstancedBufferAttribute(new Float32Array(c.nrm), 4));
      g.setAttribute('iCol', new THREE.InstancedBufferAttribute(new Float32Array(c.col), 3));
      g.instanceCount = c.pos.length / 4;
      const box = new THREE.Box3();
      for (let i = 0; i < c.pos.length; i += 4) box.expandByPoint(V(c.pos[i], c.pos[i + 1], c.pos[i + 2]));
      box.expandByScalar(1);
      g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(g, mat);
      m.userData.depth = dep;
      m.castShadow = true;
      m.layers.set(LAYER.REFLECT);
      m.layers.enable(LAYER.SHADOW);
      if (this.overhead) m.layers.set(LAYER.SHADOW);
      group.add(m);
    }
  }
}

export function castAndReflect(m: THREE.Mesh) {
  m.castShadow = true;
  m.userData.depth = depthMat;
  m.layers.set(LAYER.REFLECT);
  m.layers.enable(LAYER.SHADOW);
  return m;
}

/** Kinds of scenery that repeat. One geometry each, drawn many times. */
interface Many {
  geo: THREE.BufferGeometry;
  at: Map<string, { m: THREE.Matrix4[]; c: THREE.Color[] }>;
}
const WIDE = 24;
const TREES = 7;
interface TreeShape {
  geo: THREE.BufferGeometry;
  blobs: { p: THREE.Vector3; r: number; n: number; s: number }[];
  r: number;
}
const GREENS = ['#3c7a2c', '#4a8a2e', '#2f6b35', '#5c9430', '#2c6440'],
  GOLDS = ['#c98a22', '#b8641c', '#d3a52c'];

/** Collects scenery and bakes it into a handful of culled meshes. */
export class Kit {
  R: () => number;
  leaves: Leaves;
  obstacles: Obstacle[] = [];
  lamps: Lamp[] = [];
  smokes: THREE.Vector3[] = [];
  /** Last touch on the colours of everything built. */
  tone?: (g: THREE.BufferGeometry) => void;
  /** Patches in the town's paving: x, z, radius, and 1 for lawn or 2 for sand. */
  lawns: [number, number, number, number][] = [];
  /** Footprints of the houses, for the town map. */
  houses: { x: number; z: number; ry: number; w: number; d: number; roof: string }[] = [];
  private cells = new Map<string, THREE.BufferGeometry[]>();
  private many = new Map<string, Many>();
  private trees: TreeShape[] = [];
  constructor(
    seed: number,
    readonly mobile: boolean,
  ) {
    this.R = seeded(seed);
    this.leaves = new Leaves(this.R);
  }
  rnd(a: number, b: number) {
    return a + this.R() * (b - a);
  }
  pick<T>(a: readonly T[]) {
    return a[Math.floor(this.R() * a.length)];
  }

  raw(g: THREE.BufferGeometry, x: number, z: number) {
    const k = chunkOf(x, z),
      c = this.cells.get(k);
    if (c) c.push(g);
    else this.cells.set(k, [g]);
  }
  add(g: THREE.BufferGeometry, x: number, z: number, o: Place = {}) {
    const m = new THREE.Matrix4().compose(
      V(x, heightAt(x, z) + (o.y ?? 0), z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)),
      V(1, 1, 1).multiplyScalar(o.s ?? 1),
    );
    this.raw(g.clone().applyMatrix4(m), x, z);
  }
  /** Place one more of something that appears many times. The shape is only built the first time. */
  inst(key: string, make: () => THREE.BufferGeometry, x: number, z: number, o: Place = {}, tint?: string | THREE.Color) {
    let q = this.many.get(key);
    if (!q) this.many.set(key, (q = { geo: make(), at: new Map() }));
    const k = `${Math.floor(x / WIDE)},${Math.floor(z / WIDE)}`,
      s = o.s ?? 1;
    let c = q.at.get(k);
    if (!c) q.at.set(k, (c = { m: [], c: [] }));
    c.m.push(
      new THREE.Matrix4().compose(
        V(x, heightAt(x, z) + (o.y ?? 0), z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)),
        V(s, s * (o.sy ?? 1), s),
      ),
    );
    c.c.push(tint ? new THREE.Color(tint) : new THREE.Color(1, 1, 1));
  }
  block(x: number, z: number, r: number) {
    this.obstacles.push({ x, z, r });
  }
  lamp(x: number, y: number, z: number, r: number, col: [number, number, number], flick = 0.08) {
    this.lamps.push({ pos: V(x, heightAt(x, z) + y, z), r, col: V(...col), flick });
  }
  /** Scatter with minimum spacing in a ring around the arena. */
  ring(
    n: number,
    r0: number,
    r1: number,
    gap: number,
    fn: (x: number, z: number) => void,
    ok: (x: number, z: number, d: number) => boolean = () => true,
  ) {
    const spots: [number, number][] = [];
    let tries = 0;
    while (spots.length < n && tries++ < n * 40) {
      const a = this.R() * 6.283,
        d = r0 + Math.pow(this.R(), 0.8) * (r1 - r0),
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      if (waterDepth(x, z) > 0 || !ok(x, z, d) || spots.some(([u, v]) => Math.hypot(u - x, v - z) < gap)) continue;
      spots.push([x, z]);
      fn(x, z);
    }
  }
  /**
   * Scatter over the whole map in a band around the edge of the walkable ground: `d0` to `d1` metres
   * outside it, negative for inside. One item for every `per` square metres, at least `gap` apart.
   */
  fill(
    d0: number,
    d1: number,
    per: number,
    gap: number,
    fn: (x: number, z: number, d: number) => void,
    ok: (x: number, z: number, d: number) => boolean = () => true,
    wet = false,
  ) {
    const S = mapSize() - 4,
      R = this.R,
      cells = new Map<number, [number, number][]>(),
      tries = Math.round((S * S) / per);
    for (let i = 0; i < tries; i++) {
      // A few throws for each item, since the spacing turns some away.
      for (let t = 0; t < 3; t++) {
        const x = (R() - 0.5) * S,
          z = (R() - 0.5) * S,
          d = edgeAt(x, z);
        if (d < d0 || d > d1) break;
        if ((!wet && waterDepth(x, z) > 0) || !ok(x, z, d)) continue;
        const u = Math.floor(x / gap),
          v = Math.floor(z / gap);
        let near = false;
        for (let a = -1; a <= 1 && !near; a++)
          for (let b = -1; b <= 1 && !near; b++)
            near = (cells.get((u + a) * 4096 + v + b) ?? []).some(([p, q]) => Math.hypot(p - x, q - z) < gap);
        if (near) continue;
        const k = u * 4096 + v,
          l = cells.get(k);
        if (l) l.push([x, z]);
        else cells.set(k, [[x, z]]);
        fn(x, z, d);
        break;
      }
    }
  }
  /** Tall things may not stand between the camera and ground you can walk on. */
  tall = (x: number, z: number) => edgeAt(x - 1.6, z - 1.6) > 0.4 && edgeAt(x - 3.4, z - 3.4) > -0.6 && edgeAt(x - 5, z - 5) > -3;
  /** The camera looks from +x +z, so tall things on that side must stand further out. */
  clearView(R: number) {
    return (x: number, z: number, d: number) => !(x + z > R * 0.4 && d < R + 3.6 + (x + z) * 0.24);
  }

  limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, col: string, o: PartOpts) {
    const d = b.clone().sub(a),
      l = d.length(),
      g = new THREE.CylinderGeometry(r1, r0, l, 8, 1, false).translate(0, l / 2, 0);
    return part(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())).translate(a.x, a.y, a.z), col, o);
  }
  trunk(h: number, r: number, lean: number, col: string, twist = 0) {
    const R = this.R,
      g = new THREE.CylinderGeometry(r * 0.5, r, h, 14, 16, true).translate(0, h / 2, 0),
      p = g.attributes.position,
      s = R() * 50,
      la = R() * 6.28;
    const off = (t: number) => [
      Math.cos(la) * (lean * t * t + Math.sin(t * 2.4 + s) * 0.22) + Math.sin(t * 7 + s) * twist,
      Math.sin(la) * (lean * t * t + Math.sin(t * 2.4 + s) * 0.22) + Math.cos(t * 6 + s) * twist,
    ];
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        t = y / h,
        a = Math.atan2(p.getZ(i), p.getX(i)),
        root = Math.exp(-t * 11) * (0.75 + 0.75 * Math.pow(Math.abs(Math.sin(a * 2.5 + s)), 2));
      const k = 1 + root * 1.5 + (vnoise(a * 1.6 + s, y * 0.9) - 0.5) * 0.4,
        [ox, oz] = off(t);
      p.setX(i, p.getX(i) * k + ox);
      p.setZ(i, p.getZ(i) * k + oz);
    }
    g.computeVertexNormals();
    const [tx, tz] = off(1);
    return { g: part(g, col, { pat: PAT.BARK }), top: V(tx, h, tz) };
  }
  /** One of a handful of tree shapes, turned and scaled so no two look alike. */
  private treeShape(i: number): TreeShape {
    if (this.trees[i]) return this.trees[i];
    const R = this.R,
      h = 5.2 + R() * 2.4,
      r = 0.3 + R() * 0.16,
      { g, top } = this.trunk(h, r, (R() - 0.5) * 1.6, '#ffffff'),
      gs = [g],
      n = 5 + Math.floor(R() * 3),
      blobs = [{ p: V(top.x, top.y + 0.5, top.z), r: 1.7, n: 96, s: 0.72 }];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.28 + R(),
        l = 1.3 + R() * 1.1,
        b = V(top.x * 0.8 + Math.cos(a) * l, h * (0.7 + R() * 0.28), top.z * 0.8 + Math.sin(a) * l);
      gs.push(this.limb(V(top.x * 0.55, h * 0.68, top.z * 0.55), b, r * 0.34, 0.05, '#ffffff', { pat: PAT.BARK }));
      blobs.push({ p: b, r: 0.95 + R() * 0.55, n: 66, s: 0.66 });
    }
    return (this.trees[i] = { geo: merge(gs), blobs, r });
  }
  tree(x: number, z: number, big: number, palette = GREENS, goldChance = 0.16, bark = '#5b412c') {
    const R = this.R,
      i = Math.floor(R() * TREES),
      T = this.treeShape(i),
      ry = R() * 6.28,
      y = heightAt(x, z) - 0.15,
      gold = R() < goldChance,
      q = this.mobile ? 0.72 : 1;
    this.inst(`tree${i}`, () => T.geo, x, z, { ry, s: big, y: -0.15 }, R() < 0.2 ? '#8d8574' : bark);
    for (const b of T.blobs) {
      const c = b.p.clone().applyAxisAngle(up, ry).multiplyScalar(big);
      this.leaves.blob(V(x + c.x, y + c.y, z + c.z), b.r * big, (b.n * q) | 0, b.s, this.pick(gold ? GOLDS : palette));
    }
    this.block(x, z, T.r * big * 1.7);
  }
  private deadShape() {
    const R = this.R,
      h = 3.6 + R() * 2.4,
      r = 0.26 + R() * 0.14,
      { g, top } = this.trunk(h, r, (R() - 0.5) * 2.6, '#ffffff', 0.16),
      gs = [g];
    const grow = (a: THREE.Vector3, d: THREE.Vector3, l: number, w: number, k: number) => {
      const b = a.clone().addScaledVector(d, l);
      gs.push(this.limb(a, b, w, w * 0.55, '#ffffff', { pat: PAT.BARK }));
      if (k <= 0) return;
      for (let i = 0; i < 2; i++)
        grow(
          b,
          d
            .clone()
            .add(V(R() - 0.5, R() * 0.7 - 0.12, R() - 0.5).multiplyScalar(1.5))
            .normalize(),
          l * 0.68,
          w * 0.55,
          k - 1,
        );
    };
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 6.28 + R();
      grow(
        top.clone().add(V(-top.x * 0.2 * i, -i * h * 0.12, -top.z * 0.2 * i)),
        V(Math.cos(a), 0.55 + R() * 0.5, Math.sin(a)).normalize(),
        0.8 + R() * 0.6,
        r * 0.4,
        2,
      );
    }
    return merge(gs);
  }
  deadTree(x: number, z: number, big: number, col = '#3b3430') {
    this.inst(`dead${Math.floor(this.R() * 6)}`, () => this.deadShape(), x, z, { ry: this.R() * 6.28, s: big, y: -0.12 }, col);
    this.block(x, z, 0.52 * big);
  }
  bush(x: number, z: number, col: string, s = this.rnd(0.45, 0.95)) {
    this.leaves.blob(V(x, heightAt(x, z) + s * 0.5, z), s, 38, 0.44, col, 0.8);
  }
  fern(x: number, z: number, col: string, s = 1) {
    this.inst('fern', () => part(frond.clone(), '#ffffff', { wind: 0.5 }), x, z, { ry: this.R() * 6, s }, col);
  }
  rock(x: number, z: number, s: number, solid = true, col = '#6d7672', pat: number = PAT.STONE) {
    if (s < 0.3) {
      this.inst(
        `pebble${Math.floor(this.R() * 4)}${pat}`,
        () =>
          part(roughen(new THREE.IcosahedronGeometry(1, 1), 0.75, 1.3, this.R() * 90).scale(1.1, 0.72, 0.95), '#ffffff', {
            pat,
            flat: true,
          }),
        x,
        z,
        { ry: this.R() * 6, y: s * 0.18, s },
        col,
      );
      if (solid) this.block(x, z, s);
      return;
    }
    const g = roughen(new THREE.IcosahedronGeometry(s, s > 0.3 ? 3 : 1), 0.75, 1.3 / s, this.R() * 90);
    g.scale(1.1, 0.72, 0.95);
    this.add(part(g, col, { pat, flat: true }), x, z, { ry: this.R() * 6, y: s * 0.18 });
    if (solid) this.block(x, z, s);
  }
  pillar(x: number, z: number, h: number, tilt = 0, col = '#87908b') {
    const R = this.R,
      g = [part(new THREE.CylinderGeometry(0.62, 0.68, 0.28, 8).translate(0, 0.12, 0), col, { pat: PAT.STONE, flat: true })];
    let y = 0.26;
    while (y < h) {
      const s = 0.5 + R() * 0.12,
        c = new THREE.CylinderGeometry(0.4, 0.42, s, 12, 2);
      roughen(c, 0.18, 2, R() * 50);
      c.rotateY(R());
      g.push(part(c.translate((R() - 0.5) * 0.05, y + s / 2, (R() - 0.5) * 0.05), col, { pat: PAT.STONE, flat: true }));
      y += s + 0.015;
    }
    if (h > 2.2)
      g.push(
        part(new THREE.BoxGeometry(1.05, 0.24, 1.05).translate(0, y + 0.1, 0), col, { pat: PAT.STONE }),
        part(new THREE.BoxGeometry(0.88, 0.1, 0.88).translate(0, y - 0.05, 0), col, { pat: PAT.STONE }),
      );
    this.add(merge(g), x, z, { rz: tilt, ry: 0.4 });
    this.block(x, z, 0.66);
  }
  /** Rune arch with a glowing core, reused by shrines and the town portal. */
  arch(x: number, z: number, ry: number, rune: string, col = '#828c88', s = 1) {
    const g: THREE.BufferGeometry[] = [
      part(new THREE.CylinderGeometry(1.7, 1.95, 0.34, 12).translate(0, 0.12, 0), col, { pat: PAT.STONE, flat: true }),
      part(new THREE.CylinderGeometry(1.2, 1.35, 0.32, 12).translate(0, 0.44, 0), col, { pat: PAT.STONE, flat: true }),
    ];
    for (const k of [1, -1])
      for (let i = 0; i < 7; i++) {
        const a = i * 0.215,
          px = k * (1.12 * Math.cos(a) - 0.02),
          py = 0.85 + i * 0.47;
        g.push(part(new THREE.BoxGeometry(0.46, 0.58, 0.5).rotateZ(k * a).translate(px, py, 0), col, { pat: PAT.STONE }));
        if (i > 0 && i < 6)
          g.push(part(new THREE.BoxGeometry(0.09, 0.26, 0.54).rotateZ(k * a).translate(px, py, 0), rune, { pat: PAT.RUNE, emis: 1.8 }));
      }
    this.add(merge(g), x, z, { ry, y: 0.1, s });
  }
  shroom(x: number, z: number, col: string, light: [number, number, number], n = 6, spread = 0.55) {
    for (let i = 0; i < n; i++) {
      const a = this.R() * 6.28,
        d = this.R() * spread,
        s = 0.5 + this.R() * 0.8;
      this.add(
        merge([
          part(new THREE.CylinderGeometry(0.045, 0.07, 0.34, 6).translate(0, 0.16, 0), '#d8cfb8'),
          part(new THREE.SphereGeometry(0.19, 10, 6, 0, 6.3, 0, 1.6).scale(1, 0.75, 1).translate(0, 0.3, 0), col, { emis: 1.25 }),
        ]),
        x + Math.cos(a) * d,
        z + Math.sin(a) * d,
        { s },
      );
    }
    this.lamp(x, 0.55, z, 3.4, light);
  }
  /** Tree-sized toadstool. */
  toadstool(x: number, z: number, s: number, cap: string, glow: string, light?: [number, number, number]) {
    const { g, top } = this.trunk(3.4 * s, 0.34 * s, (this.R() - 0.5) * 1.2, '#b8ab98');
    const gs = [g];
    const c = new THREE.SphereGeometry(1.55 * s, 22, 10, 0, 6.3, 0, 1.62).scale(1, 0.62, 1),
      p = c.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      p.setY(i, p.getY(i) + Math.sin(a * 5 + s * 9) * 0.05 * s - (p.getY(i) < 0.1 ? 0.12 * s : 0));
    }
    c.computeVertexNormals();
    gs.push(part(c.translate(top.x, top.y - 0.15 * s, top.z), cap, { pat: PAT.FUNGUS, emis: 0.35 }));
    gs.push(
      part(new THREE.CylinderGeometry(1.5 * s, 0.35 * s, 0.34 * s, 22, 1, true).translate(top.x, top.y - 0.12 * s, top.z), glow, {
        emis: 0.55,
      }),
    );
    for (let i = 0; i < 5; i++) {
      const a = this.R() * 6.28,
        q = 0.2 + this.R() * 0.2;
      gs.push(
        part(
          new THREE.SphereGeometry(q * s, 8, 5, 0, 6.3, 0, 1.6)
            .scale(1, 0.6, 1)
            .translate(Math.cos(a) * 0.5 * s, 0.25 * s + this.R() * 0.3, Math.sin(a) * 0.5 * s),
          cap,
          { emis: 0.12 },
        ),
      );
    }
    this.add(merge(gs), x, z, { y: -0.1 });
    this.block(x, z, 0.55 * s);
    if (light) this.lamp(x + top.x, top.y - 0.8 * s, z + top.z, 5.5 * s, light, 0.05);
  }
  tomb(x: number, z: number, kind = Math.floor(this.R() * 4), ry = 0.785 + (this.R() - 0.5) * 0.5) {
    const c = this.pick(['#6d7480', '#7b8088', '#5d6672']),
      g: THREE.BufferGeometry[] = [part(new THREE.BoxGeometry(0.95, 0.16, 0.42).translate(0, 0.06, 0), c, { pat: PAT.STONE })];
    if (kind === 0)
      g.push(
        part(new THREE.BoxGeometry(0.7, 0.8, 0.2).translate(0, 0.5, 0), c, { pat: PAT.STONE }),
        part(new THREE.CylinderGeometry(0.35, 0.35, 0.2, 14).rotateX(Math.PI / 2).translate(0, 0.9, 0), c, { pat: PAT.STONE }),
      );
    else if (kind === 1)
      g.push(
        part(new THREE.BoxGeometry(0.2, 1.35, 0.18).translate(0, 0.75, 0), c, { pat: PAT.STONE }),
        part(new THREE.BoxGeometry(0.78, 0.2, 0.18).translate(0, 1.05, 0), c, { pat: PAT.STONE }),
        part(new THREE.TorusGeometry(0.24, 0.05, 5, 14).translate(0, 1.05, 0), c, { pat: PAT.STONE }),
      );
    else if (kind === 2)
      g.push(
        part(new THREE.CylinderGeometry(0.16, 0.3, 1.5, 4).rotateY(0.785).translate(0, 0.85, 0), c, { pat: PAT.STONE, flat: true }),
        part(new THREE.OctahedronGeometry(0.17).translate(0, 1.7, 0), c, { pat: PAT.STONE, flat: true }),
      );
    else
      g.push(
        part(new THREE.BoxGeometry(0.75, 0.55, 0.18).translate(0, 0.38, 0), c, { pat: PAT.STONE }),
        part(new THREE.BoxGeometry(0.34, 0.3, 0.18).rotateZ(0.4).translate(-0.18, 0.72, 0), c, { pat: PAT.STONE }),
      );
    this.add(merge(g), x, z, { ry, rz: (this.R() - 0.5) * 0.22, rx: (this.R() - 0.5) * 0.16 });
    this.add(
      part(roughen(new THREE.SphereGeometry(0.6, 10, 5, 0, 6.3, 0, 1.6).scale(0.8, 0.25, 1.35), 0.3, 2, this.R() * 9), '#3a3228', {
        pat: PAT.HIDE,
      }),
      x + Math.sin(ry) * 0.95,
      z + Math.cos(ry) * 0.95,
      { ry },
    );
    this.block(x, z, 0.42);
  }
  fence(x0: number, z0: number, x1: number, z1: number) {
    const l = Math.hypot(x1 - x0, z1 - z0),
      n = Math.max(1, Math.round(l / 0.3)),
      ry = Math.atan2(-(z1 - z0), x1 - x0),
      I = { metal: 0.6 } as PartOpts;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        x = x0 + (x1 - x0) * t,
        z = z0 + (z1 - z0) * t;
      if (this.R() < 0.06) continue;
      const h = i % 7 === 0 ? 1.35 : 1.1;
      this.add(
        merge([
          part(new THREE.BoxGeometry(i % 7 === 0 ? 0.09 : 0.035, h, i % 7 === 0 ? 0.09 : 0.035).translate(0, h / 2, 0), '#2a2d36', I),
          part(new THREE.ConeGeometry(0.05, 0.14, 4).translate(0, h + 0.06, 0), '#3b3f4b', I),
        ]),
        x,
        z,
        { ry, rz: (this.R() - 0.5) * 0.12 },
      );
    }
    for (const y of [0.3, 0.95]) {
      const mx = (x0 + x1) / 2,
        mz = (z0 + z1) / 2;
      this.add(part(new THREE.BoxGeometry(l, 0.04, 0.03), '#2a2d36', I), mx, mz, { ry, y });
    }
  }
  lanternPost(x: number, z: number, light: [number, number, number] = [2.4, 1.5, 0.6], h = 2.5, col = '#ffc46a') {
    const I = { metal: 0.6 } as PartOpts;
    this.add(
      merge([
        part(new THREE.CylinderGeometry(0.05, 0.08, h, 7).translate(0, h / 2, 0), '#2b2e36', I),
        part(new THREE.CylinderGeometry(0.16, 0.2, 0.16, 8).translate(0, 0.08, 0), '#3a3e48', I),
        part(new THREE.BoxGeometry(0.5, 0.05, 0.05).translate(0.2, h, 0), '#2b2e36', I),
        part(new THREE.BoxGeometry(0.2, 0.28, 0.2).translate(0.42, h - 0.24, 0), col, { pat: PAT.WINDOW, emis: 2.4 }),
        part(new THREE.ConeGeometry(0.2, 0.14, 4).rotateY(0.785).translate(0.42, h - 0.04, 0), '#2b2e36', I),
        part(new THREE.BoxGeometry(0.24, 0.04, 0.24).translate(0.42, h - 0.4, 0), '#2b2e36', I),
      ]),
      x,
      z,
      { ry: 0.6 },
    );
    this.block(x, z, 0.16);
    this.lamp(x + 0.35, h - 0.3, z - 0.24, 6, light, 0.06);
  }
  candles(x: number, z: number, n = 5) {
    for (let i = 0; i < n; i++) {
      const a = this.R() * 6.28,
        d = this.R() * 0.4,
        h = 0.1 + this.R() * 0.22;
      this.add(
        merge([
          part(new THREE.CylinderGeometry(0.045, 0.055, h, 7).translate(0, h / 2, 0), '#d9cda8'),
          part(new THREE.ConeGeometry(0.03, 0.11, 5).translate(0, h + 0.05, 0), '#ffb347', { emis: 3 }),
        ]),
        x + Math.cos(a) * d,
        z + Math.sin(a) * d,
      );
    }
    this.lamp(x, 0.6, z, 3.6, [1.9, 0.95, 0.3], 0.18);
  }
  basalt(x: number, z: number, n: number, h: number) {
    for (let i = 0; i < n; i++) {
      const a = this.R() * 6.28,
        d = this.R() * 0.34 * Math.sqrt(n),
        q = h * this.rnd(0.45, 1.1),
        r = this.rnd(0.26, 0.42);
      this.inst(
        'basalt',
        () => part(new THREE.CylinderGeometry(1, 1.04, 1, 6).translate(0, 0.5, 0), '#ffffff', { pat: PAT.HIDE, flat: true }),
        x + Math.cos(a) * d,
        z + Math.sin(a) * d,
        { ry: this.R() * 0.3, s: r, sy: q / r, y: -0.2 },
        this.pick(['#3a3436', '#2e2a2d', '#453b3a']),
      );
    }
    this.block(x, z, 0.36 * Math.sqrt(n) + 0.1);
  }
  crystals(x: number, z: number, col: string, light: [number, number, number], n = 6, s = 1) {
    for (let i = 0; i < n; i++) {
      const h = this.rnd(0.5, 1.3) * s,
        a = this.R() * 6.28;
      this.add(
        part(new THREE.ConeGeometry(0.17 * s, h, 5).translate(0, h / 2 - 0.05, 0), col, { emis: 0.8, flat: true }),
        x + Math.cos(a) * 0.25 * s,
        z + Math.sin(a) * 0.25 * s,
        { rx: Math.sin(a) * 0.5, rz: -Math.cos(a) * 0.5 },
      );
    }
    this.block(x, z, 0.36 * s);
    this.lamp(x, 0.7 * s, z, 4 * s, light);
  }
  /** Curved rib or tentacle rising from the ground. */
  rib(x: number, z: number, h: number, ry: number, col: string, pat: number, curl = 1.5) {
    const n = 11,
      gs: THREE.BufferGeometry[] = [],
      pt = (t: number) => V(Math.sin(t * curl) * h * 0.75, Math.sin(t * 2.0) * h * 0.92, 0);
    for (let i = 0; i < n; i++) {
      const a = pt(i / n),
        b = pt((i + 1.15) / n),
        w = 0.3 * h * 0.28 * (1 - i / n) + 0.03;
      gs.push(this.limb(a, b, w, w * 0.88, col, { pat }));
    }
    this.add(merge(gs), x, z, { ry, y: -0.15 });
    this.block(x, z, 0.12 * h);
  }
  obelisk(x: number, z: number, h: number, rune: string, col = '#23222e') {
    const g = [
      part(new THREE.CylinderGeometry(0.26, 0.5, h, 4).rotateY(0.785).translate(0, h / 2, 0), col, { pat: PAT.STONE, flat: true }),
      part(new THREE.ConeGeometry(0.27, 0.5, 4).rotateY(0.785).translate(0, h + 0.24, 0), col, { pat: PAT.STONE, flat: true }),
      part(new THREE.BoxGeometry(1.15, 0.3, 1.15).translate(0, 0.1, 0), col, { pat: PAT.STONE }),
    ];
    for (let i = 0; i < 4; i++)
      for (const s of [0, 1]) {
        const y = 0.6 + (i * h) / 5,
          w = 0.38 - (y / h) * 0.13;
        const b = new THREE.BoxGeometry(0.12, 0.2, 0.04);
        g.push(part(s ? b.translate(0, y, w) : b.rotateY(Math.PI / 2).translate(w, y, 0), rune, { pat: PAT.RUNE, emis: 2 }));
      }
    this.add(merge(g), x, z, { ry: this.R() * 0.4, rz: (this.R() - 0.5) * 0.12 });
    this.block(x, z, 0.6);
  }

  build(group: THREE.Group, cut = true) {
    const u = solidUniforms();
    u.uCut.value = cut ? 1 : 0;
    const mat = solidMat(u);
    for (const gs of this.cells.values()) {
      const m = castAndReflect(new THREE.Mesh(merge(gs), mat));
      this.tone?.(m.geometry);
      m.geometry.computeBoundingSphere();
      group.add(m);
    }
    for (const q of this.many.values())
      for (const c of q.at.values()) {
        const m = castAndReflect(new THREE.InstancedMesh(q.geo, mat, c.m.length)) as THREE.InstancedMesh;
        c.m.forEach((k, i) => m.setMatrixAt(i, k));
        c.c.forEach((k, i) => m.setColorAt(i, k));
        m.computeBoundingSphere();
        group.add(m);
      }
    this.leaves.build(group);
    return u;
  }
}

const frond = (() => {
  const ps: number[] = [];
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * 6.28,
      n = V(-Math.sin(a), 0, Math.cos(a)),
      f = (t: number) => V(Math.cos(a) * t * 0.62, Math.sin(t * 2.5) * 0.36, Math.sin(a) * t * 0.62),
      w = (t: number) => (0.085 * (1 - t) + 0.005) * (1 + 0.5 * Math.sin(t * 40));
    for (let s = 0; s < 6; s++) {
      const t0 = s / 6,
        t1 = (s + 1) / 6,
        p0 = f(t0),
        p1 = f(t1),
        q = [
          p0.clone().addScaledVector(n, w(t0)),
          p0.clone().addScaledVector(n, -w(t0)),
          p1.clone().addScaledVector(n, w(t1)),
          p1.clone().addScaledVector(n, -w(t1)),
        ];
      for (const i of [0, 1, 2, 2, 1, 3]) ps.push(q[i].x, q[i].y, q[i].z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      ps.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  return g;
})();

/** Grass in culled patches. Each tuft can be mown and grows back. */
export class Grass {
  private patches: { dat: THREE.InstancedBufferAttribute; pos: Float32Array }[] = [];
  private cells = new Map<number, number[]>();
  private cutList = new Map<number, Set<number>>();
  constructor(
    group: THREE.Group,
    R: () => number,
    count: number,
    arena: number,
    dens: number,
    flowers: [string, string, string],
    glow: number,
    /** Replaces the usual thinning towards the middle, for maps with paved streets. */
    where?: (x: number, z: number) => number,
  ) {
    const tri: number[] = [];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.7,
        x = Math.cos(a) * 0.09,
        z = Math.sin(a) * 0.09,
        w = 0.024,
        c = Math.cos(a + 0.8) * w,
        s = Math.sin(a + 0.8) * w,
        h = 0.6 + (i % 3) * 0.2;
      tri.push(x - c, 0, z - s, x + c, 0, z + s, x * 1.9, h, z * 1.9);
    }
    const by = new Map<string, { pos: number[]; dat: number[] }>(),
      big = mapSize() > WORLD,
      out = big ? 7 : 9.5,
      S = mapSize() - 4,
      // `count` is what one round arena needs, so a larger map gets more of it.
      tries = big ? Math.round((count * 1.25 * S * S) / (Math.PI * (arena + 9.5) ** 2)) : count * 7;
    let n = 0;
    for (let t = 0; t < tries && (big || n < count); t++) {
      const a = R() * 6.283,
        l = Math.sqrt(R()) * (arena + 9.5),
        x = big ? (R() - 0.5) * S : Math.cos(a) * l,
        z = big ? (R() - 0.5) * S : Math.sin(a) * l,
        e = edgeAt(x, z);
      if (e > out) continue;
      const y = heightAt(x, z);
      if (y < WATER_Y + 0.03) continue;
      const d = e + arena,
        bare = big ? Math.min(1, Math.max(0, (trailAt(x, z) - 1) / 1.7)) : 1,
        open = big ? (1 - paveAt(x, z)) * 0.42 * Math.max(0, vnoise(x * 0.22 + 7, z * 0.22) * 2 - 0.45) : 0,
        q = where
          ? where(x, z)
          : (Math.max(0, Math.min(1, (d - arena * 0.56 + (vnoise(x * 0.6, z * 0.6) - 0.5) * 6) / 3.5)) * (big ? 0.85 : 1) +
              open +
              (vnoise(x * 0.9 + 40, z * 0.9 + 40) > 0.66 ? 0.35 : 0.015)) *
            dens *
            bare;
      if (R() > q) continue;
      const k = R(),
        key = chunkOf(x, z);
      let b = by.get(key);
      if (!b) by.set(key, (b = { pos: [], dat: [] }));
      b.pos.push(x, y, z, 0.17 + R() * 0.2 + Math.min(1, q) * 0.13);
      b.dat.push(R() * 6.28, 1, R(), k < 0.022 ? 1 : k < 0.034 ? 2 : k < 0.04 ? 3 : 0);
      n++;
    }
    const mat = grassMat(flowers, glow),
      base = new THREE.Float32BufferAttribute(tri, 3);
    for (const b of by.values()) {
      const g = new THREE.InstancedBufferGeometry(),
        pos = new Float32Array(b.pos),
        dat = new THREE.InstancedBufferAttribute(new Float32Array(b.dat), 4);
      dat.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('position', base);
      g.setAttribute('iPos', new THREE.InstancedBufferAttribute(pos, 4));
      g.setAttribute('iDat', dat);
      g.instanceCount = pos.length / 4;
      const box = new THREE.Box3(),
        i = this.patches.length;
      for (let k = 0; k < pos.length / 4; k++) {
        const x = pos[k * 4],
          z = pos[k * 4 + 2];
        box.expandByPoint(V(x, pos[k * 4 + 1], z));
        const c = this.cell(x, z),
          l = this.cells.get(c);
        if (l) l.push(i * 65536 + k);
        else this.cells.set(c, [i * 65536 + k]);
      }
      g.boundingSphere = box.expandByScalar(0.8).getBoundingSphere(new THREE.Sphere());
      this.patches.push({ dat, pos });
      const m = new THREE.Mesh(g, mat);
      m.layers.set(LAYER.MAIN);
      group.add(m);
    }
  }
  private cell(x: number, z: number) {
    return Math.floor(x + 256) * 512 + Math.floor(z + 256);
  }
  /** Mow inside an arc. Fills `out` with a few cut tufts for debris. */
  cut(x: number, z: number, r: number, ang: number, half: number, out: THREE.Vector3[]) {
    out.length = 0;
    for (let i = Math.floor(x - r); i <= x + r; i++)
      for (let j = Math.floor(z - r); j <= z + r; j++)
        for (const id of this.cells.get(this.cell(i, j)) ?? []) {
          const pi = Math.floor(id / 65536),
            k = id % 65536,
            { dat, pos } = this.patches[pi],
            a = dat.array as Float32Array,
            dx = pos[k * 4] - x,
            dz = pos[k * 4 + 2] - z;
          if (dx * dx + dz * dz > r * r || a[k * 4 + 1] < 0.6) continue;
          const d = Math.atan2(dx, dz) - ang;
          if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > half) continue;
          a[k * 4 + 1] = 0.25;
          let s = this.cutList.get(pi);
          if (!s) this.cutList.set(pi, (s = new Set()));
          s.add(k);
          if (out.length < 22 && Math.random() < 0.5) out.push(V(pos[k * 4], pos[k * 4 + 1] + 0.15, pos[k * 4 + 2]));
        }
  }
  update(dt: number) {
    for (const [pi, s] of this.cutList) {
      const { dat } = this.patches[pi],
        a = dat.array as Float32Array;
      for (const k of s) {
        a[k * 4 + 1] += dt * 0.03;
        if (a[k * 4 + 1] >= 1) {
          a[k * 4 + 1] = 1;
          s.delete(k);
        }
      }
      dat.needsUpdate = true;
      if (!s.size) this.cutList.delete(pi);
    }
  }
}
