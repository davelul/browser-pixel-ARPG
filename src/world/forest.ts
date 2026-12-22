import * as THREE from 'three';
import { G, LAYER, WATER_Y } from '../engine/globals';
import { depthMat, grassMat, groundMat, leafDepthMat, leafMat, solidMat, waterMat } from '../engine/materials';
import { merge, part, PAT, roughen, seeded, vnoise, type PartOpts } from '../engine/util';
import { heightAt, makeGround, makeHeightTex, LAYOUT as K, waterDepth, WORLD } from './terrain';

export interface Obstacle { x: number; z: number; r: number }
export interface Lamp { pos: THREE.Vector3; r: number; col: THREE.Vector3; flick: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function leafTexture() {
  const n = 32, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d')!; const R = seeded(7);
  for (let i = 0; i < 11; i++) {
    const a = R() * 6.28, r = R() * 9.5, px = 16 + Math.cos(a) * r, py = 16 + Math.sin(a) * r; const l = Math.floor(90 + R() * 165);
    x.save(); x.translate(px, py); x.rotate(R() * 6.28); x.fillStyle = `rgb(${l},${l},${l})`; x.beginPath(); x.ellipse(0, 0, 4.6, 2.3, 0, 0, 7); x.fill();
    x.fillStyle = `rgb(${l * 0.6 | 0},${l * 0.6 | 0},${l * 0.6 | 0})`; x.fillRect(-4, 0, 8, 1); x.restore();
  }
  const im = x.getImageData(0, 0, n, n); for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] > 110 ? 255 : 0; x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; return t;
}

class Leaves {
  pos: number[] = []; nrm: number[] = []; col: number[] = [];
  constructor(private R: () => number) {}
  blob(c: THREE.Vector3, r: number, n: number, size: number, col: string, flatY = 0.75) {
    const base = new THREE.Color(col), R = this.R;
    for (let i = 0; i < n; i++) {
      const u = R() * 2 - 1, a = R() * 6.283, s = Math.sqrt(1 - u * u), d = V(s * Math.cos(a), u, s * Math.sin(a)), k = r * (0.72 + 0.32 * R());
      this.pos.push(c.x + d.x * k, c.y + d.y * k * flatY, c.z + d.z * k, size * (0.75 + R() * 0.5));
      this.nrm.push(d.x, d.y, d.z, R()); const v = 0.8 + R() * 0.4; this.col.push(base.r * v, base.g * v, base.b * (0.8 + R() * 0.4));
    }
  }
  build(tex: THREE.Texture) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv;
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(this.pos), 4)); g.setAttribute('iNrm', new THREE.InstancedBufferAttribute(new Float32Array(this.nrm), 4)); g.setAttribute('iCol', new THREE.InstancedBufferAttribute(new Float32Array(this.col), 3));
    g.instanceCount = this.pos.length / 4;
    const m = new THREE.Mesh(g, leafMat(tex)); m.userData.depth = leafDepthMat(tex); m.castShadow = true; m.frustumCulled = false; m.layers.set(LAYER.REFLECT); m.layers.enable(LAYER.SHADOW); return m;
  }
}

function trunkGeo(R: () => number, h: number, r: number, lean: number, col: string) {
  const g = new THREE.CylinderGeometry(r * 0.5, r, h, 11, 12, true).translate(0, h / 2, 0), p = g.attributes.position; const s = R() * 50, la = R() * 6.28;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = y / h, a = Math.atan2(p.getZ(i), p.getX(i)); const root = Math.exp(-t * 11) * (0.75 + 0.75 * Math.pow(Math.abs(Math.sin(a * 2.5 + s)), 2));
    const k = 1 + root * 1.5 + (vnoise(a * 1.6 + s, y * 0.9) - 0.5) * 0.35; const b = Math.sin(t * 2.4 + s) * 0.22;
    p.setX(i, p.getX(i) * k + Math.cos(la) * (lean * t * t + b * t)); p.setZ(i, p.getZ(i) * k + Math.sin(la) * (lean * t * t + b * t));
  }
  g.computeVertexNormals();
  return { g: part(g, col, { pat: PAT.BARK }), top: V(Math.cos(la) * (lean + Math.sin(2.4 + s) * 0.22), h, Math.sin(la) * (lean + Math.sin(2.4 + s) * 0.22)) };
}
function limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, col: string, o: PartOpts) {
  const d = b.clone().sub(a), l = d.length(); const g = new THREE.CylinderGeometry(r1, r0, l, 7, 1, false).translate(0, l / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())).translate(a.x, a.y, a.z); return part(g, col, o);
}

export class Forest {
  group = new THREE.Group(); obstacles: Obstacle[] = []; lamps: Lamp[] = [];
  private grassDat!: THREE.InstancedBufferAttribute; private grassPos!: Float32Array; private cells = new Map<number, number[]>(); private cutList = new Set<number>();
  private crystal!: THREE.Mesh;

  constructor(mobile: boolean) {
    const R = seeded(20261222), tex = leafTexture(), leaves = new Leaves(R), solids: THREE.BufferGeometry[] = [];
    const add = (g: THREE.BufferGeometry, x: number, z: number, o: { ry?: number; s?: number; y?: number; rx?: number; rz?: number } = {}) => {
      const m = new THREE.Matrix4().compose(V(x, heightAt(x, z) + (o.y ?? 0), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), V(1, 1, 1).multiplyScalar(o.s ?? 1)); solids.push(g.clone().applyMatrix4(m));
    };

    // ---- terrain and water
    const ground = new THREE.Mesh(makeGround(), groundMat()); ground.layers.set(LAYER.MAIN); this.group.add(ground);
    const wg = new THREE.PlaneGeometry(26, 26).rotateX(-Math.PI / 2).translate(0, WATER_Y, 0);
    const water = new THREE.Mesh(wg, waterMat(makeHeightTex(), WORLD)); water.layers.set(LAYER.MAIN); water.renderOrder = 5; this.group.add(water);

    // ---- trees. The near side (towards the camera) stays open so the arena is readable.
    const greens = ['#3c7a2c', '#4a8a2e', '#2f6b35', '#5c9430', '#2c6440'], golds = ['#c98a22', '#b8641c', '#d3a52c'];
    const tree = (x: number, z: number, big: number) => {
      const h = (5.2 + R() * 2.4) * big, r = (0.30 + R() * 0.16) * big, y = heightAt(x, z) - 0.15; const { g, top } = trunkGeo(R, h, r, (R() - 0.5) * 1.6, R() < 0.2 ? '#8d8574' : '#5b412c');
      solids.push(g.translate(x, y, z)); const gold = R() < 0.16, col = () => (gold ? golds : greens)[Math.floor(R() * (gold ? 3 : 5))]; const n = 5 + Math.floor(R() * 3);
      const T = V(x + top.x, y + top.y, z + top.z); leaves.blob(T.clone().add(V(0, 0.5, 0)), 1.7 * big, 90, 0.74, col());
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + R(), l = (1.3 + R() * 1.1) * big, b = V(x + top.x * 0.8 + Math.cos(a) * l, y + h * (0.70 + R() * 0.28), z + top.z * 0.8 + Math.sin(a) * l);
        solids.push(limb(V(x + top.x * 0.55, y + h * 0.68, z + top.z * 0.55), b, r * 0.34, 0.05, '#5b412c', { pat: PAT.BARK })); leaves.blob(b, (0.95 + R() * 0.55) * big, mobile ? 46 : 62, 0.68, col()); }
      this.obstacles.push({ x, z, r: r * 1.7 });
    };
    const spots: [number, number][] = []; let tries = 0;
    while (spots.length < 44 && tries++ < 3000) {
      const a = R() * 6.283, d = 10 + Math.pow(R(), 0.8) * 12, x = Math.cos(a) * d, z = Math.sin(a) * d, near = x + z;
      if (near > 4 && d < 13 + near * 0.42) continue; if (waterDepth(x, z) > 0) continue;
      if (spots.some(([u, v]) => Math.hypot(u - x, v - z) < 2.35)) continue; spots.push([x, z]); tree(x, z, 0.9 + R() * 0.4);
    }

    // ---- undergrowth
    for (let i = 0; i < 74; i++) { const a = R() * 6.283, d = 9.4 + R() * 7, x = Math.cos(a) * d, z = Math.sin(a) * d; if (waterDepth(x, z) > 0) continue; const s = 0.45 + R() * 0.5; leaves.blob(V(x, heightAt(x, z) + s * 0.5, z), s, 34, 0.46, R() < 0.12 ? '#a8571d' : greens[Math.floor(R() * 5)], 0.8); }
    const frond = (() => { const ps: number[] = []; for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.28; for (let s = 0; s < 4; s++) { const f = (t: number) => V(Math.cos(a) * t * 0.62, Math.sin(t * 2.5) * 0.36, Math.sin(a) * t * 0.62); const w = (t: number) => 0.085 * (1 - t) + 0.005; const t0 = s / 4, t1 = (s + 1) / 4, p0 = f(t0), p1 = f(t1), n = V(-Math.sin(a), 0, Math.cos(a)); const q = [p0.clone().addScaledVector(n, w(t0)), p0.clone().addScaledVector(n, -w(t0)), p1.clone().addScaledVector(n, w(t1)), p1.clone().addScaledVector(n, -w(t1))]; for (const i of [0, 1, 2, 2, 1, 3]) ps.push(q[i].x, q[i].y, q[i].z); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(ps.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g; })();
    for (let i = 0; i < 90; i++) { const a = R() * 6.283, d = 7.9 + R() * 7, x = Math.cos(a) * d, z = Math.sin(a) * d; if (waterDepth(x, z) > 0) continue; add(part(frond.clone(), R() < 0.5 ? '#4f8f2f' : '#3a7c3a', { wind: 0.5 }), x, z, { ry: R() * 6, s: 0.8 + R() * 0.7 }); }

    // ---- rocks, ruins, log
    const rock = (x: number, z: number, s: number, solid = true) => { const g = roughen(new THREE.IcosahedronGeometry(s, 2), 0.75, 1.3 / s, R() * 90); g.scale(1.1, 0.72, 0.95); add(part(g, '#6d7672', { pat: PAT.STONE, flat: true }), x, z, { ry: R() * 6, y: s * 0.18 }); if (solid) this.obstacles.push({ x, z, r: s * 1.0 }); };
    for (const [x, z, s] of [[-10.6, 1.3, 1.1], [-9.8, 2.6, 0.6], [2.2, -10.6, 1.0], [3.4, -10.2, 0.55], [9.9, -4.8, 0.9], [10.4, 1.2, 0.75], [-4.4, 9.9, 0.85], [5.4, 9.4, 0.7], [-3.6, -8.4, 0.62], [-4.9, -7.9, 0.4], [-9.9, -2.4, 0.7]] as const) rock(x * K, z * K, s);
    for (let i = 0; i < 46; i++) { const a = R() * 6.28, d = 3 + R() * 9; rock(Math.cos(a) * d, Math.sin(a) * d, 0.06 + R() * 0.12, false); }
    const pillar = (px: number, pz: number, h: number, tilt = 0) => { const x = px * K, z = pz * K;
      const g = [part(new THREE.CylinderGeometry(0.62, 0.68, 0.28, 8).translate(0, 0.12, 0), '#7e8784', { pat: PAT.STONE, flat: true })]; let y = 0.26; while (y < h) { const s = 0.5 + R() * 0.12, c = new THREE.CylinderGeometry(0.40, 0.42, s, 10, 2); roughen(c, 0.18, 2, R() * 50); c.rotateY(R()); g.push(part(c.translate((R() - 0.5) * 0.05, y + s / 2, (R() - 0.5) * 0.05), '#87908b', { pat: PAT.STONE, flat: true })); y += s + 0.015; }
      if (h > 2.2) g.push(part(new THREE.BoxGeometry(1.05, 0.24, 1.05).translate(0, y + 0.1, 0), '#8f9892', { pat: PAT.STONE })); add(merge(g), x, z, { rz: tilt, ry: 0.4 }); this.obstacles.push({ x, z, r: 0.66 }); };
    pillar(-7.7, 0.6, 2.9, 0.04); pillar(0.7, -8.3, 3.1); pillar(5.9, -6.3, 1.2, -0.09); pillar(8.5, -0.3, 0.7); pillar(-5.3, 6.9, 1.0, 0.1);
    { const g: THREE.BufferGeometry[] = []; for (let i = 0; i < 4; i++) g.push(part(roughen(new THREE.CylinderGeometry(0.4, 0.41, 0.62, 10, 2), 0.16, 2, i * 9).rotateZ(Math.PI / 2).translate(i * 0.68, 0.34, (R() - 0.5) * 0.12), '#87908b', { pat: PAT.STONE, flat: true })); add(merge(g), 5.3 * K, -8.0 * K, { ry: 0.5 }); this.obstacles.push({ x: 5.4, z: -7.4, r: 1.0 }); }
    { const g = part(roughen(new THREE.CylinderGeometry(0.34, 0.42, 4.2, 12, 8), 0.25, 1.4, 5), '#6b4d33', { pat: PAT.BARK }); g.rotateZ(Math.PI / 2 - 0.05).translate(2.3, 0.3, 0); add(g, -7.0 * K, 8.4 * K, { ry: 0.8 }); }

    // ---- shrine: the focal point, a rune stone holding a floating crystal
    const sx = -6.6 * K, sz = -9.6 * K; { const g: THREE.BufferGeometry[] = []; g.push(part(new THREE.CylinderGeometry(1.7, 1.95, 0.34, 10).translate(0, 0.12, 0), '#7d8683', { pat: PAT.STONE, flat: true }), part(new THREE.CylinderGeometry(1.2, 1.35, 0.32, 10).translate(0, 0.44, 0), '#8a938f', { pat: PAT.STONE, flat: true }));
      const arch = (s: number) => { for (let i = 0; i < 6; i++) { const a = i * 0.24; g.push(part(new THREE.BoxGeometry(0.46, 0.62, 0.5).rotateZ(s * a).translate(s * (1.05 * Math.cos(a) - 0.02), 0.85 + i * 0.5, 0), '#828c88', { pat: PAT.STONE })); if (i > 0 && i < 5) g.push(part(new THREE.BoxGeometry(0.09, 0.26, 0.54).rotateZ(s * a).translate(s * (1.05 * Math.cos(a) - 0.02), 0.85 + i * 0.5, 0), '#46d8ff', { pat: PAT.RUNE, emis: 1.8 })); } }; arch(1); arch(-1);
      add(merge(g), sx, sz, { ry: 0.62, y: 0.1 }); this.obstacles.push({ x: sx, z: sz, r: 1.9 });
      this.crystal = new THREE.Mesh(part(new THREE.OctahedronGeometry(0.34).scale(0.75, 1.5, 0.75), '#5fdcff', { emis: 1.7, flat: true }), solidMat()); this.crystal.position.set(sx, heightAt(sx, sz) + 1.75, sz); this.setLayers(this.crystal); this.group.add(this.crystal);
      this.lamps.push({ pos: this.crystal.position.clone(), r: 6.5, col: new THREE.Vector3(0.35, 1.7, 2.4), flick: 0.12 }); }

    // ---- luminous mushrooms
    const shroom = (px: number, pz: number, col: string, l: THREE.Vector3) => { const x = px * K, z = pz * K; for (let i = 0; i < 6; i++) { const a = R() * 6.28, d = R() * 0.55, s = 0.5 + R() * 0.8; add(merge([part(new THREE.CylinderGeometry(0.045, 0.07, 0.34, 6).translate(0, 0.16, 0), '#d8cfb8'), part(new THREE.SphereGeometry(0.19, 9, 5, 0, 6.3, 0, 1.6).scale(1, 0.75, 1).translate(0, 0.30, 0), col, { emis: 1.25 })]), x + Math.cos(a) * d, z + Math.sin(a) * d, { s }); } this.lamps.push({ pos: V(x, heightAt(x, z) + 0.55, z), r: 3.4, col: l, flick: 0.08 }); };
    shroom(-10.4, -0.2, '#35e0c8', V(0.2, 1.5, 1.2)); shroom(-2.4, -9.9, '#b45cff', V(1.1, 0.35, 1.8)); shroom(9.3, -3.2, '#35e0c8', V(0.2, 1.4, 1.2)); shroom(-6.4, 8.0, '#b45cff', V(1.0, 0.35, 1.7));

    const sm = new THREE.Mesh(merge(solids), solidMat()); this.setLayers(sm); this.group.add(sm);
    this.group.add(leaves.build(tex));

    // ---- unseen canopy above the clearing: it only casts the dappled light and shapes the shafts
    { const g: THREE.BufferGeometry[] = []; const sun = G.uSunDir.value; for (let i = 0; i < 120; i++) { const x = (R() - 0.5) * 27, z = (R() - 0.5) * 27; if (vnoise(x * 0.32 + 50, z * 0.32) < 0.47) continue; const c = new THREE.CircleGeometry(0.45 + R() * 0.85, 6); c.lookAt(sun); const y = 11; c.translate(x + (sun.x / sun.y) * y, y, z + (sun.z / sun.y) * y); g.push(part(c, '#000000')); }
      const m = new THREE.Mesh(merge(g), depthMat); m.userData.depth = depthMat; m.castShadow = true; m.layers.set(LAYER.SHADOW); this.group.add(m); }
    this.buildGrass(R, mobile ? 11000 : 19000);
  }

  private setLayers(m: THREE.Mesh) { m.layers.set(LAYER.REFLECT); m.layers.enable(LAYER.SHADOW); m.castShadow = true; m.userData.depth = depthMat; }

  private buildGrass(R: () => number, count: number) {
    const tri: number[] = []; for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.cos(a) * 0.09, z = Math.sin(a) * 0.09, w = 0.028, c = Math.cos(a + 0.8) * w, s = Math.sin(a + 0.8) * w, h = 0.65 + (i % 3) * 0.17; tri.push(x - c, 0, z - s, x + c, 0, z + s, x * 1.9, h, z * 1.9); }
    const pos: number[] = [], dat: number[] = []; let t = 0;
    while (pos.length / 4 < count && t++ < count * 8) {
      const a = R() * 6.283, d = Math.sqrt(R()) * 18.5, x = Math.cos(a) * d, z = Math.sin(a) * d; const y = heightAt(x, z); if (y < WATER_Y + 0.03) continue;
      const dens = Math.max(0, Math.min(1, (d - 5.0 + (vnoise(x * 0.6, z * 0.6) - 0.5) * 5) / 3)) + (vnoise(x * 0.9 + 40, z * 0.9 + 40) > 0.66 ? 0.35 : 0.015); if (R() > dens) continue;
      const k = R(); pos.push(x, y, z, 0.17 + R() * 0.20 + Math.min(1, dens) * 0.13); dat.push(R() * 6.28, 1, R(), k < 0.022 ? 1 : k < 0.034 ? 2 : k < 0.04 ? 3 : 0);
    }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); this.grassPos = new Float32Array(pos);
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(this.grassPos, 4)); this.grassDat = new THREE.InstancedBufferAttribute(new Float32Array(dat), 4); this.grassDat.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iDat', this.grassDat); g.instanceCount = pos.length / 4;
    for (let i = 0; i < pos.length / 4; i++) { const k = this.cell(pos[i * 4], pos[i * 4 + 2]); let c = this.cells.get(k); if (!c) this.cells.set(k, (c = [])); c.push(i); }
    const m = new THREE.Mesh(g, grassMat()); m.frustumCulled = false; m.layers.set(LAYER.MAIN); this.group.add(m);
  }
  private cell(x: number, z: number) { return Math.floor(x + 32) * 64 + Math.floor(z + 32); }

  /** Mow grass inside a sword arc. Returns positions of a few cut tufts for debris. */
  cut(x: number, z: number, r: number, ang: number, half: number, out: THREE.Vector3[]) {
    const a = this.grassDat.array as Float32Array, p = this.grassPos; out.length = 0;
    for (let i = Math.floor(x - r); i <= x + r; i++) for (let j = Math.floor(z - r); j <= z + r; j++) for (const k of this.cells.get(this.cell(i, j)) ?? []) {
      const dx = p[k * 4] - x, dz = p[k * 4 + 2] - z; if (dx * dx + dz * dz > r * r || a[k * 4 + 1] < 0.6) continue; const d = Math.atan2(dx, dz) - ang; if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) > half) continue;
      a[k * 4 + 1] = 0.25; this.cutList.add(k); if (out.length < 22 && Math.random() < 0.5) out.push(V(p[k * 4], p[k * 4 + 1] + 0.15, p[k * 4 + 2]));
    }
  }
  update(dt: number, t: number) {
    this.crystal.rotation.y = t * 0.9; this.crystal.position.y = this.lamps[0].pos.y + Math.sin(t * 1.5) * 0.09;
    if (this.cutList.size) { const a = this.grassDat.array as Float32Array; for (const k of this.cutList) { a[k * 4 + 1] += dt * 0.03; if (a[k * 4 + 1] >= 1) { a[k * 4 + 1] = 1; this.cutList.delete(k); } } this.grassDat.needsUpdate = true; }
  }
}
