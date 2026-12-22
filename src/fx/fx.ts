import * as THREE from 'three';
import { G, LAYER, MAX_LIGHTS, MAX_RIPPLES, SPLAT_SIZE, WATER_Y } from '../engine/globals';
import { beamMat, depthMat, discMat, fxMat, ribbonMat, slimeMat, slimeUniforms } from '../engine/materials';
import { NOISE } from '../engine/shaders';
import { rnd } from '../engine/util';
import { heightAt, waterDepth } from '../world/terrain';

export const SHAPE = { GLOW: 0, PIXEL: 1, SPARK: 2, LEAF: 3, RING: 4, PUFF: 5 } as const;
interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; s0: number; s1: number; r: number; g: number; b: number; a: number; life: number; max: number; rot: number; spin: number; shape: number; add: number; grav: number; drag: number; stretch: number; ground: boolean; sway: number }
export type PInit = Partial<Omit<P, 'max'>> & { col?: THREE.Color };

export class Particles {
  mesh: THREE.Mesh; private ps: P[] = []; private pos; private col; private dat; private geo = new THREE.InstancedBufferGeometry();
  constructor(private cap: number) {
    const q = new THREE.PlaneGeometry(1, 1); this.geo.index = q.index; this.geo.attributes.position = q.attributes.position;
    const mk = (n: string) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); this.geo.setAttribute(n, a); return a; };
    this.pos = mk('iPos'); this.col = mk('iCol'); this.dat = mk('iDat'); this.mesh = new THREE.Mesh(this.geo, fxMat()); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 10;
  }
  add(o: PInit) {
    if (this.ps.length >= this.cap) this.ps.shift();
    const p: P = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 0.1, s1: 0, r: 1, g: 1, b: 1, a: 1, life: 0.5, max: 0, rot: 0, spin: 0, shape: 1, add: 1, grav: 0, drag: 0, stretch: 0, ground: false, sway: 0, ...o };
    if (o.col) { p.r = o.col.r; p.g = o.col.g; p.b = o.col.b; } p.max = p.life; this.ps.push(p);
  }
  burst(n: number, at: THREE.Vector3, sp: number, up: number, o: PInit) {
    for (let i = 0; i < n; i++) { const a = rnd(6.283), v = sp * rnd(0.3, 1); this.add({ x: at.x, y: at.y, z: at.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * rnd(0.2, 1), ...o, life: (o.life ?? 0.5) * rnd(0.6, 1.2) }); }
  }
  update(dt: number) {
    const R = G.uBR.value, U = G.uBU.value; let n = 0; const A = this.pos.array as Float32Array, C = this.col.array as Float32Array, D = this.dat.array as Float32Array;
    this.ps = this.ps.filter((p) => (p.life -= dt) > 0);
    for (const p of this.ps) {
      p.vy -= p.grav * dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
      if (p.sway) { p.x += Math.sin(p.life * 2.6 + p.max * 9) * p.sway * dt; p.z += Math.cos(p.life * 2.1 + p.max * 5) * p.sway * dt; }
      if (p.ground) { const h = Math.max(heightAt(p.x, p.z), WATER_Y) + 0.03; if (p.y < h) { p.y = h; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; if (Math.abs(p.vy) < 0.4) p.spin = 0; } }
      const t = 1 - p.life / p.max, s = p.s0 + (p.s1 - p.s0) * t; let rot = p.rot, st = 1;
      if (p.stretch) { const a = p.vx * R.x + p.vy * R.y + p.vz * R.z, b = p.vx * U.x + p.vy * U.y + p.vz * U.z; rot = Math.atan2(b, a); st = 1 + Math.hypot(a, b) * p.stretch; }
      A[n * 4] = p.x; A[n * 4 + 1] = p.y; A[n * 4 + 2] = p.z; A[n * 4 + 3] = s; C[n * 4] = p.r; C[n * 4 + 1] = p.g; C[n * 4 + 2] = p.b; C[n * 4 + 3] = p.a * Math.min(1, p.life / p.max * 2.5) * Math.min(1, t * 12 + 0.3);
      D[n * 4] = rot; D[n * 4 + 1] = st; D[n * 4 + 2] = p.shape; D[n * 4 + 3] = p.add; n++;
    }
    this.geo.instanceCount = n; this.pos.needsUpdate = this.col.needsUpdate = this.dat.needsUpdate = true;
  }
}

/** Persistent goo painted into a texture that the ground shader reads. */
export class SplatMap {
  rt = [0, 1].map(() => new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }))[0];
  private q: { x: number; z: number; s: number; c: THREE.Color; a: number; st: number }[] = []; private scene = new THREE.Scene(); private cam: THREE.OrthographicCamera; private mesh: THREE.InstancedMesh; private seeds: THREE.InstancedBufferAttribute; private fade: THREE.Scene; private t = 0; private cleared = false;
  constructor() {
    const h = SPLAT_SIZE / 2; this.cam = new THREE.OrthographicCamera(-h, h, h, -h, 0, 10); this.cam.position.z = 5; const g = new THREE.PlaneGeometry(2, 2); this.seeds = new THREE.InstancedBufferAttribute(new Float32Array(64), 1); g.setAttribute('iS', this.seeds);
    const blend = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation } as const;
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, ...blend, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute float iS; varying vec2 vU; varying float vS; varying vec3 vC; void main(){ vU=position.xy; vS=iS; vC=instanceColor; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `precision highp float; in vec2 vU; in float vS; in vec3 vC; out vec4 o; ${NOISE} void main(){ float a=atan(vU.y,vU.x),r=length(vU); float e=.52+.30*(noise(vec2(cos(a),sin(a))*2.2+vS*17.)-.5)*2.; float sp=pow(noise(vec2(a*2.7+vS*31.,3.)),4.)*.75; e+=sp; float t=smoothstep(e,e*.35,r); vec2 g=vU*3.+vS*9.; vec2 c=hash2(floor(g))*.5+.25; t=max(t,step(length(fract(g)-c),.17*hash(floor(g)+vS))*step(r,.95)*step(.45,r)*.7); if(t<.02) discard; o=vec4(vC*t,t); }` });
    this.mesh = new THREE.InstancedMesh(g, m, 64); this.mesh.setColorAt(0, new THREE.Color()); this.mesh.frustumCulled = false; this.scene.add(this.mesh);
    this.fade = new THREE.Scene(); const f = new THREE.Mesh(new THREE.PlaneGeometry(SPLAT_SIZE, SPLAT_SIZE), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, ...blend, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`, fragmentShader: `precision highp float; out vec4 o; void main(){ o=vec4(0.,0.,0.,.018); }` })); this.fade.add(f); G.uSplat.value = this.rt.texture;
  }
  add(x: number, z: number, s: number, c: THREE.Color, st = 1, a = rnd(6.28)) { if (this.q.length < 200) this.q.push({ x, z, s, c, a, st }); }
  flush(r: THREE.WebGLRenderer, dt: number) {
    r.setRenderTarget(this.rt); if (!this.cleared) { r.setClearColor(0, 0); r.clear(); this.cleared = true; }
    this.t += dt; if (this.t > 0.9) { this.t = 0; r.render(this.fade, this.cam); }
    if (!this.q.length) return; const n = Math.min(64, this.q.length), M = new THREE.Matrix4(), E = new THREE.Euler();
    // Texture v grows with world z, so the splat plane maps (x, z) straight onto (x, y).
    for (let i = 0; i < n; i++) { const s = this.q[i]; M.makeRotationFromEuler(E.set(0, 0, s.a)); M.scale(new THREE.Vector3(s.s * s.st, s.s, 1)); M.setPosition(s.x, s.z, 0); this.mesh.setMatrixAt(i, M); this.mesh.setColorAt(i, s.c); this.seeds.setX(i, Math.random()); }
    this.q.splice(0, n); this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true; this.seeds.needsUpdate = true; r.render(this.scene, this.cam);
  }
}

interface Drop { p: THREE.Vector3; v: THREE.Vector3; s: number; c: THREE.Color; life: number }
/** Flying blobs of slime. Instanced solids so they catch light, cast shadows and reflect. */
export class Goo {
  mesh: THREE.InstancedMesh; private ds: Drop[] = []; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private S = new THREE.Vector3(); private D = new THREE.Vector3(); private Y = new THREE.Vector3(0, 1, 0);
  constructor(private fx: Fx, private cap = 260) {
    const g = new THREE.IcosahedronGeometry(1, 1); const u = slimeUniforms(); u.uEyes.value = 0; u.uWob.value = 0; const m = slimeMat(u);
    m.vertexShader = m.vertexShader.replace('varying float vCut;', 'varying float vCut; varying vec3 vIC;').replace('void main(){', 'void main(){ vIC=instanceColor;'); m.fragmentShader = m.fragmentShader.replace('in float vCut;', 'in float vCut; in vec3 vIC;').replace('vec3 uCol,uDeep,uCore;', 'vec3 uCol_,uDeep_,uCore_;\n#define uCol vIC\n#define uDeep (vIC*.45)\n#define uCore (vIC*.45)\n');
    this.mesh = new THREE.InstancedMesh(g, m, cap); this.mesh.setColorAt(0, new THREE.Color()); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.castShadow = true; this.mesh.userData.depth = depthMat; this.mesh.layers.set(LAYER.REFLECT); this.mesh.layers.enable(LAYER.SHADOW);
  }
  spray(at: THREE.Vector3, n: number, c: THREE.Color, sp: number, up: number, dir?: number, spread = 0.9, size = 0.1) {
    for (let i = 0; i < n; i++) { if (this.ds.length >= this.cap) this.ds.shift(); const a = dir === undefined ? rnd(6.283) : dir + (Math.random() + Math.random() - 1) * spread, v = sp * rnd(0.25, 1.15); this.ds.push({ p: at.clone().add(new THREE.Vector3(rnd(-0.15, 0.15), rnd(-0.1, 0.2), rnd(-0.15, 0.15))), v: new THREE.Vector3(Math.sin(a) * v, up * rnd(0.25, 1.1), Math.cos(a) * v), s: size * rnd(0.4, 1.35), c, life: 3 }); }
  }
  update(dt: number) {
    this.ds = this.ds.filter((d) => { d.v.y -= 15 * dt; d.p.addScaledVector(d.v, dt); const h = heightAt(d.p.x, d.p.z); d.life -= dt;
      if (d.p.y < Math.max(h, WATER_Y)) { if (waterDepth(d.p.x, d.p.z) > 0.02) this.fx.ripple(d.p.x, d.p.z, d.s * 3); else { const l = Math.hypot(d.v.x, d.v.z); this.fx.splat.add(d.p.x, d.p.z, d.s * 2.5, d.c, 1 + l * 0.1, Math.atan2(d.v.z, d.v.x)); } return false; } return d.life > 0; });
    let n = 0; for (const d of this.ds) { const l = d.v.length(); this.Q.setFromUnitVectors(this.Y, this.D.copy(d.v).divideScalar(l + 0.001)); const k = 1 + Math.min(1.5, l * 0.11); this.S.set(d.s / Math.sqrt(k), d.s * k, d.s / Math.sqrt(k)); this.mesh.setMatrixAt(n, this.M.compose(d.p, this.Q, this.S)); this.mesh.setColorAt(n, d.c); n++; }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor!.needsUpdate = true;
  }
}

/** Swept trail behind a blade. */
export class Ribbon {
  mesh: THREE.Mesh; private s: { a: THREE.Vector3; b: THREE.Vector3; t: number }[] = []; private pos; private at; private n = 180; col = new THREE.Color(2.2, 1.7, 0.9); life = 0.2;
  constructor() { const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(this.n * 6), 3); this.at = new THREE.BufferAttribute(new Float32Array(this.n * 4), 2); g.setAttribute('position', this.pos); g.setAttribute('aT', this.at); const ix: number[] = []; for (let i = 0; i < this.n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); this.mesh = new THREE.Mesh(g, ribbonMat(this.col)); this.mesh.frustumCulled = false; this.mesh.layers.set(LAYER.FX); this.mesh.renderOrder = 11; }
  /** `brk` hides the segment joining this sample to the previous swing. */
  push(a: THREE.Vector3, b: THREE.Vector3, brk = false) { if (brk && this.s.length) { this.s.push({ a: this.s[this.s.length - 1].b.clone(), b: this.s[this.s.length - 1].b.clone(), t: 9 }); this.s.push({ a: b.clone(), b: b.clone(), t: 9 }); } this.s.push({ a: a.clone(), b: b.clone(), t: 0 }); while (this.s.length > this.n) this.s.shift(); }
  update(dt: number) { for (const s of this.s) s.t += dt; while (this.s.length && this.s[0].t > this.life) this.s.shift(); const n = this.s.length; for (let i = 0; i < n; i++) { const s = this.s[i], k = Math.min(1, s.t / this.life); this.pos.setXYZ(i * 2, s.a.x, s.a.y, s.a.z); this.pos.setXYZ(i * 2 + 1, s.b.x, s.b.y, s.b.z); this.at.setXY(i * 2, k, 0); this.at.setXY(i * 2 + 1, k, 1); } this.mesh.geometry.setDrawRange(0, Math.max(0, (n - 1) * 6)); this.mesh.visible = n > 1; this.pos.needsUpdate = this.at.needsUpdate = true; }
}

const discGeo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
const beamGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
interface Disc { m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; t: number; dur: number; r: number }
interface Flash { p: THREE.Vector3; c: THREE.Vector3; r: number; t: number; dur: number }

export class Fx {
  group = new THREE.Group(); parts: Particles; splat = new SplatMap(); goo: Goo; private discs: Disc[] = []; private flashes: Flash[] = []; private rip: THREE.Vector4[] = []; private req: { p: THREE.Vector3; c: THREE.Vector3; r: number; w: number }[] = [];
  constructor(mobile: boolean) { this.parts = new Particles(mobile ? 700 : 1400); this.goo = new Goo(this, mobile ? 180 : 300); this.group.add(this.parts.mesh, this.goo.mesh); }
  ripple(x: number, z: number, s: number) { this.rip.push(new THREE.Vector4(x, z, 0, Math.min(1.6, s))); if (this.rip.length > MAX_RIPPLES) this.rip.shift(); }
  splash(x: number, z: number, s: number) { this.ripple(x, z, s); this.parts.burst(Math.ceil(7 * s), new THREE.Vector3(x, WATER_Y + 0.03, z), 1.3 * s, 2.6 * s, { grav: 9, life: 0.5, s0: 0.06, s1: 0.03, r: 0.6, g: 0.85, b: 0.9, add: 0.5, a: 0.9 }); }
  disc(kind: number, p: THREE.Vector3, r: number, dur: number, c: THREE.Color) { const m = new THREE.Mesh(discGeo, discMat(kind)); m.position.set(p.x, Math.max(heightAt(p.x, p.z), WATER_Y) + 0.05, p.z); m.scale.setScalar(r); m.material.uniforms.uCol.value = c; m.material.uniforms.uSeed.value = rnd(99); m.layers.set(LAYER.FX); m.renderOrder = kind === 1 ? 1 : 3; this.group.add(m); const d = { m, t: 0, dur, r }; this.discs.push(d); return d; }
  flash(p: THREE.Vector3, r: number, dur: number, c: [number, number, number]) { this.flashes.push({ p: p.clone(), c: new THREE.Vector3(...c), r, t: 0, dur }); if (this.flashes.length > 12) this.flashes.shift(); }
  /** Ask for a light this frame. The strongest requests win the uniform slots. */
  light(p: THREE.Vector3, r: number, c: THREE.Vector3, w: number) { this.req.push({ p, c, r, w }); }
  beam(c: THREE.Color) { const m = new THREE.Mesh(beamGeo, beamMat()); m.material.uniforms.uCol.value = c; m.layers.set(LAYER.FX); m.renderOrder = 4; m.frustumCulled = false; this.group.add(m); return m; }
  update(dt: number) {
    this.goo.update(dt); this.parts.update(dt);
    this.discs = this.discs.filter((d) => { d.t += dt; if (d.t >= d.dur) { this.group.remove(d.m); d.m.material.dispose(); return false; } d.m.material.uniforms.uK.value = d.t / d.dur; return true; });
    this.rip = this.rip.filter((r) => (r.z += dt) < 2.4); G.uRip.value.forEach((v, i) => { const r = this.rip[i]; if (r) v.copy(r); else v.set(0, 0, 0, 0); });
    this.flashes = this.flashes.filter((f) => { f.t += dt; const k = 1 - f.t / f.dur; if (k <= 0) return false; this.req.push({ p: f.p, c: f.c.clone().multiplyScalar(k * k), r: f.r, w: 50 * k }); return true; });
    this.req.sort((a, b) => b.w - a.w); for (let i = 0; i < MAX_LIGHTS; i++) { const q = this.req[i]; if (q) { G.uLP.value[i].set(q.p.x, q.p.y, q.p.z, q.r); G.uLC.value[i].copy(q.c); } else { G.uLP.value[i].set(0, -99, 0, 0.001); G.uLC.value[i].set(0, 0, 0); } } this.req.length = 0;
  }
  /** Fireflies, drifting pollen and falling leaves around the hero. */
  ambient(dt: number, c: THREE.Vector3, n: number) {
    if (Math.random() < dt * 16 * n) this.parts.add({ x: c.x + rnd(-9, 9), y: rnd(0.4, 4.5), z: c.z + rnd(-9, 9), vx: 0.25, vy: rnd(-0.12, 0.1), sway: 0.35, life: rnd(3, 6), s0: 0.05, s1: 0.05, r: 1.9, g: 1.45, b: 0.7, a: 0.75 });
    if (Math.random() < dt * 3 * n) { const a = rnd(6.28), d = rnd(6, 11); this.parts.add({ x: Math.cos(a) * d, y: rnd(0.3, 1.6), z: Math.sin(a) * d, vy: 0.12, sway: 0.9, life: rnd(2.5, 5), s0: 0.09, s1: 0.09, r: 0.9, g: 2.6, b: 0.8 }); }
    if (Math.random() < dt * 3.4 * n) this.parts.add({ x: c.x + rnd(-10, 8), y: rnd(5, 7), z: c.z + rnd(-9, 9), vx: 0.6, vy: -0.75, sway: 1.1, spin: rnd(-4, 4), rot: rnd(6), life: 9, s0: 0.17, s1: 0.17, shape: SHAPE.LEAF, add: 0, ...(Math.random() < 0.5 ? { r: 0.62, g: 0.30, b: 0.05 } : { r: 0.32, g: 0.42, b: 0.07 }), ground: true });
  }
}
