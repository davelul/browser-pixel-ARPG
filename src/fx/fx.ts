import * as THREE from 'three';
import { G, LAMP_ID, LAYER, MAX_CASTERS, MAX_LIGHTS, MAX_RIPPLES, SPLAT_SIZE, WATER_Y } from '../engine/globals';
import { beamMat, depthMat, discMat, fxMat, laserMat, ribbonMat, slimeMat, slimeUniforms } from '../engine/materials';
import { NOISE } from '../engine/shaders';
import { clamp, rnd } from '../engine/util';
import { heightAt, waterDepth } from '../world/terrain';
import { Orbs } from './orbs';
import { Chunks, Slashes, Zaps } from './strike';

export const SHAPE = {
  GLOW: 0,
  PIXEL: 1,
  SPARK: 2,
  LEAF: 3,
  RING: 4,
  PUFF: 5,
  FLAME: 6,
  SNOW: 7,
  CUT: 8,
  SHARD: 9,
  GLYPH: 10,
  INK: 11,
  SHADE: 12,
  GALE: 13,
} as const;
/** Ground effect styles, see discFrag. */
export const DISC = {
  WAVE: 0,
  CRACK: 1,
  DANGER: 2,
  RUNE: 3,
  POISON: 4,
  FIRE: 5,
  ICE: 6,
  BUBBLE: 7,
  RING: 8,
  STRIP: 9,
  LAVA: 10,
  SCORCH: 11,
  SWIRL: 12,
  RAYS: 13,
  HOLD: 14,
  /** Living shadow. */
  SHADOW: 15,
  /** Shadow thrown out along the ground, once. */
  INK: 16,
  /** A ring of wind on its way out. */
  GALE: 17,
  /** The glowing gash a heavy blade leaves, along the way it is turned. */
  GASH: 18,
} as const;
/** Those that come, stay and go. The rest run their course once. */
const LASTING = new Set<number>([DISC.RUNE, DISC.POISON, DISC.FIRE, DISC.ICE, DISC.BUBBLE, DISC.LAVA, DISC.SWIRL, DISC.HOLD, DISC.SHADOW]);
interface P {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  s0: number;
  s1: number;
  r: number;
  g: number;
  b: number;
  a: number;
  life: number;
  max: number;
  rot: number;
  spin: number;
  shape: number;
  add: number;
  grav: number;
  drag: number;
  stretch: number;
  ground: boolean;
  sway: number;
  /** Fixed length to width, for streaks that do not follow their own speed. */
  wide: number;
  /** 0..1, makes flames, smoke and glyphs differ from each other. */
  seed: number;
}
export type PInit = Partial<Omit<P, 'max'>> & { col?: THREE.Color };

const BLANK: P = {
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  s0: 0.1,
  s1: 0,
  r: 1,
  g: 1,
  b: 1,
  a: 1,
  life: 0.5,
  max: 0,
  rot: 0,
  spin: 0,
  shape: 1,
  add: 1,
  grav: 0,
  drag: 0,
  stretch: 0,
  ground: false,
  sway: 0,
  wide: 1,
  seed: 0,
};
type FxMesh = THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

export class Particles {
  mesh: THREE.Mesh;
  private ps: P[] = [];
  /** Counts game time, so sprites drawn anew every frame don't pile up in hit stop or on fast screens. */
  private wait = 0;
  private spare: P[] = [];
  private drop = 0;
  private pos;
  private col;
  private dat;
  private geo = new THREE.InstancedBufferGeometry();
  constructor(private cap: number) {
    const q = new THREE.PlaneGeometry(1, 1);
    this.geo.index = q.index;
    this.geo.attributes.position = q.attributes.position;
    const mk = (n: string) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
      a.setUsage(THREE.DynamicDrawUsage);
      this.geo.setAttribute(n, a);
      return a;
    };
    this.pos = mk('iPos');
    this.col = mk('iCol');
    this.dat = mk('iDat');
    this.mesh = new THREE.Mesh(this.geo, fxMat());
    this.mesh.frustumCulled = false;
    this.mesh.layers.set(LAYER.FX);
    this.mesh.renderOrder = 10;
  }
  add(o: PInit) {
    if (o.life !== undefined && o.life <= 0.08 && this.wait > 0) return;
    // Full: the oldest ones make room, at the next update.
    if (this.ps.length - this.drop >= this.cap) this.drop++;
    const p = Object.assign(this.spare.pop() ?? ({} as P), BLANK, o);
    if (o.col) {
      p.r = o.col.r;
      p.g = o.col.g;
      p.b = o.col.b;
    }
    p.max = p.life;
    p.seed ||= Math.random();
    this.ps.push(p);
  }
  clear() {
    this.ps.length = this.drop = 0;
    this.geo.instanceCount = 0;
  }
  burst(n: number, at: THREE.Vector3, sp: number, up: number, o: PInit) {
    for (let i = 0; i < n; i++) {
      const a = rnd(6.283),
        v = sp * rnd(0.3, 1);
      this.add({
        x: at.x,
        y: at.y,
        z: at.z,
        vx: Math.cos(a) * v,
        vz: Math.sin(a) * v,
        vy: up * rnd(0.2, 1),
        ...o,
        life: (o.life ?? 0.5) * rnd(0.6, 1.2),
      });
    }
  }
  update(dt: number) {
    this.wait = (this.wait > 0 ? this.wait : 1 / 64) - dt;
    const R = G.uBR.value,
      U = G.uBU.value;
    let n = 0;
    const A = this.pos.array as Float32Array,
      C = this.col.array as Float32Array,
      D = this.dat.array as Float32Array;
    const ps = this.ps,
      len = ps.length;
    for (let i = 0; i < len; i++) {
      const p = ps[i];
      if (i < this.drop || (p.life -= dt) <= 0) {
        this.spare.push(p);
        continue;
      }
      ps[n] = p;
      p.vy -= p.grav * dt;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k;
      p.vy *= k;
      p.vz *= k;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.rot += p.spin * dt;
      if (p.sway) {
        p.x += Math.sin(p.life * 2.6 + p.max * 9) * p.sway * dt;
        p.z += Math.cos(p.life * 2.1 + p.max * 5) * p.sway * dt;
      }
      if (p.ground) {
        const h = Math.max(heightAt(p.x, p.z), WATER_Y) + 0.03;
        if (p.y < h) {
          p.y = h;
          p.vy *= -0.35;
          p.vx *= 0.6;
          p.vz *= 0.6;
          if (Math.abs(p.vy) < 0.4) p.spin = 0;
        }
      }
      const t = 1 - p.life / p.max,
        s = p.s0 + (p.s1 - p.s0) * t;
      let rot = p.rot,
        st = p.wide;
      if (p.stretch) {
        const a = p.vx * R.x + p.vy * R.y + p.vz * R.z,
          b = p.vx * U.x + p.vy * U.y + p.vz * U.z;
        rot = Math.atan2(b, a);
        st = 1 + Math.hypot(a, b) * p.stretch;
      }
      A[n * 4] = p.x;
      A[n * 4 + 1] = p.y;
      A[n * 4 + 2] = p.z;
      A[n * 4 + 3] = s;
      C[n * 4] = p.r;
      C[n * 4 + 1] = p.g;
      C[n * 4 + 2] = p.b;
      C[n * 4 + 3] = p.a * Math.min(1, (p.life / p.max) * 2.5) * Math.min(1, t * 12 + 0.3);
      D[n * 4] = rot;
      D[n * 4 + 1] = st;
      D[n * 4 + 2] = p.shape + (p.seed - 0.5) * 0.8;
      D[n * 4 + 3] = p.add;
      n++;
    }
    ps.length = n;
    this.drop = 0;
    this.geo.instanceCount = n;
    if (!n) return;
    for (const a of [this.pos, this.col, this.dat]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * 4);
      a.needsUpdate = true;
    }
  }
}

/** Persistent goo painted into a texture that the ground shader reads. */
export class SplatMap {
  rt: THREE.WebGLRenderTarget;
  private q: { x: number; z: number; s: number; c: THREE.Color; a: number; st: number }[] = [];
  private scene = new THREE.Scene();
  private cam: THREE.OrthographicCamera;
  private mesh: THREE.InstancedMesh;
  private seeds: THREE.InstancedBufferAttribute;
  private fade: THREE.Scene;
  private t = 0;
  private cleared = false;
  private spare: THREE.WebGLRenderTarget;
  private copy: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private copies = new THREE.Scene();
  constructor(px: number) {
    this.spare = new THREE.WebGLRenderTarget(px, px, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.copy = new THREE.Mesh(
      new THREE.PlaneGeometry(SPLAT_SIZE, SPLAT_SIZE),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        depthTest: false,
        depthWrite: false,
        uniforms: { uT: { value: null }, uD: { value: new THREE.Vector2() } },
        vertexShader: `out vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
        fragmentShader: `precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec2 uD; void main(){ vec2 u=vU+uD; o=u.x<0.||u.y<0.||u.x>1.||u.y>1.?vec4(0.):texture(uT,u); }`,
      }),
    );
    this.copies.add(this.copy);
    this.rt = new THREE.WebGLRenderTarget(px, px, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    G.uSplatPx.value = 1 / px;
    const h = SPLAT_SIZE / 2;
    this.cam = new THREE.OrthographicCamera(-h, h, h, -h, 0, 10);
    this.cam.position.z = 5;
    const g = new THREE.PlaneGeometry(2, 2);
    this.seeds = new THREE.InstancedBufferAttribute(new Float32Array(64), 1);
    g.setAttribute('iS', this.seeds);
    const blend = {
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
    } as const;
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      ...blend,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uNoise: G.uNoise },
      vertexShader: `attribute float iS; varying vec2 vU; varying float vS; varying vec3 vC; void main(){ vU=position.xy; vS=iS; vC=instanceColor; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
      fragmentShader: `precision highp float; in vec2 vU; in float vS; in vec3 vC; out vec4 o; ${NOISE} void main(){ float a=atan(vU.y,vU.x),r=length(vU); float e=.52+.30*(noise(vec2(cos(a),sin(a))*2.2+vS*17.)-.5)*2.; float sp=pow(noise(vec2(a*2.7+vS*31.,3.)),4.)*.75; e+=sp; float t=smoothstep(e,e*.35,r); vec2 g=vU*3.+vS*9.; vec2 c=hash2(floor(g))*.5+.25; t=max(t,step(length(fract(g)-c),.17*hash(floor(g)+vS))*step(r,.95)*step(.45,r)*.7); if(t<.02) discard; o=vec4(vC*t,t); }`,
    });
    this.mesh = new THREE.InstancedMesh(g, m, 64);
    this.mesh.setColorAt(0, new THREE.Color());
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
    this.fade = new THREE.Scene();
    const f = new THREE.Mesh(
      new THREE.PlaneGeometry(SPLAT_SIZE, SPLAT_SIZE),
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        ...blend,
        blendSrc: THREE.ZeroFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: `void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
        fragmentShader: `precision highp float; out vec4 o; void main(){ o=vec4(0.,0.,0.,.018); }`,
      }),
    );
    this.fade.add(f);
    G.uSplat.value = this.rt.texture;
  }
  add(x: number, z: number, s: number, c: THREE.Color, st = 1, a = rnd(6.28)) {
    if (this.q.length < 200) this.q.push({ x, z, s, c, a, st });
  }
  clear() {
    this.cleared = false;
    this.q.length = 0;
  }
  /** Slide the painted square along when the hero nears its side, in whole texels so nothing blurs. */
  private follow(r: THREE.WebGLRenderer) {
    const o = G.uSplatOff.value,
      h = G.uHero.value,
      step = (SPLAT_SIZE / this.rt.width) * 32;
    if (Math.abs(h.x - o.x) < 9 && Math.abs(h.z - o.y) < 9) return;
    const x = Math.round(h.x / step) * step,
      z = Math.round(h.z / step) * step,
      u = this.copy.material.uniforms;
    u.uT.value = this.rt.texture;
    u.uD.value.set((x - o.x) / SPLAT_SIZE, (z - o.y) / SPLAT_SIZE);
    r.setRenderTarget(this.spare);
    r.render(this.copies, this.cam);
    [this.rt, this.spare] = [this.spare, this.rt];
    G.uSplat.value = this.rt.texture;
    o.set(x, z);
  }
  flush(r: THREE.WebGLRenderer, dt: number) {
    this.follow(r);
    r.setRenderTarget(this.rt);
    if (!this.cleared) {
      r.setClearColor(0, 0);
      r.clear();
      this.cleared = true;
    }
    this.t += dt;
    if (this.t > 0.9) {
      this.t = 0;
      r.render(this.fade, this.cam);
    }
    if (!this.q.length) return;
    const n = Math.min(64, this.q.length),
      M = new THREE.Matrix4(),
      E = new THREE.Euler();
    // Texture v grows with world z, so the splat plane maps (x, z) straight onto (x, y).
    for (let i = 0; i < n; i++) {
      const s = this.q[i];
      M.makeRotationFromEuler(E.set(0, 0, s.a));
      M.scale(new THREE.Vector3(s.s * s.st, s.s, 1));
      M.setPosition(s.x - G.uSplatOff.value.x, s.z - G.uSplatOff.value.y, 0);
      this.mesh.setMatrixAt(i, M);
      this.mesh.setColorAt(i, s.c);
      this.seeds.setX(i, Math.random());
    }
    this.q.splice(0, n);
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
    this.seeds.needsUpdate = true;
    r.render(this.scene, this.cam);
  }
}

interface Drop {
  p: THREE.Vector3;
  v: THREE.Vector3;
  s: number;
  c: THREE.Color;
  life: number;
}
/** Flying blobs of slime. Instanced solids so they catch light, cast shadows and reflect. */
export class Goo {
  mesh: THREE.InstancedMesh;
  private ds: Drop[] = [];
  private M = new THREE.Matrix4();
  private Q = new THREE.Quaternion();
  private S = new THREE.Vector3();
  private D = new THREE.Vector3();
  private Y = new THREE.Vector3(0, 1, 0);
  constructor(
    private fx: Fx,
    private cap = 260,
  ) {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const u = slimeUniforms();
    u.uEyes.value = 0;
    u.uWob.value = 0;
    const m = slimeMat(u);
    m.vertexShader = m.vertexShader
      .replace('varying float vCut;', 'varying float vCut; varying vec3 vIC;')
      .replace('void main(){', 'void main(){ vIC=instanceColor;');
    m.fragmentShader = m.fragmentShader
      .replace('in float vCut;', 'in float vCut; in vec3 vIC;')
      .replace('vec3 uCol,uDeep,uCore;', 'vec3 uCol_,uDeep_,uCore_;\n#define uCol vIC\n#define uDeep (vIC*.45)\n#define uCore (vIC*.45)\n');
    this.mesh = new THREE.InstancedMesh(g, m, cap);
    this.mesh.setColorAt(0, new THREE.Color());
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.castShadow = true;
    this.mesh.userData.depth = depthMat;
    this.mesh.layers.set(LAYER.REFLECT);
    this.mesh.layers.enable(LAYER.SHADOW);
  }
  spray(at: THREE.Vector3, n: number, c: THREE.Color, sp: number, up: number, dir?: number, spread = 0.9, size = 0.1) {
    for (let i = 0; i < n; i++) {
      if (this.ds.length >= this.cap) this.ds.shift();
      const a = dir === undefined ? rnd(6.283) : dir + (Math.random() + Math.random() - 1) * spread,
        v = sp * rnd(0.25, 1.15);
      this.ds.push({
        p: at.clone().add(new THREE.Vector3(rnd(-0.15, 0.15), rnd(-0.1, 0.2), rnd(-0.15, 0.15))),
        v: new THREE.Vector3(Math.sin(a) * v, up * rnd(0.25, 1.1), Math.cos(a) * v),
        s: size * rnd(0.4, 1.35),
        c,
        life: 3,
      });
    }
  }
  clear() {
    this.ds.length = 0;
    this.mesh.count = 0;
  }
  update(dt: number) {
    this.ds = this.ds.filter((d) => {
      d.v.y -= 15 * dt;
      d.p.addScaledVector(d.v, dt);
      const h = heightAt(d.p.x, d.p.z);
      d.life -= dt;
      if (d.p.y < Math.max(h, WATER_Y)) {
        if (waterDepth(d.p.x, d.p.z) > 0.02) this.fx.ripple(d.p.x, d.p.z, d.s * 3);
        else {
          const l = Math.hypot(d.v.x, d.v.z);
          this.fx.splat.add(d.p.x, d.p.z, d.s * 2.5, d.c, 1 + l * 0.1, Math.atan2(d.v.z, d.v.x));
        }
        return false;
      }
      return d.life > 0;
    });
    let n = 0;
    for (const d of this.ds) {
      const l = d.v.length();
      this.Q.setFromUnitVectors(this.Y, this.D.copy(d.v).divideScalar(l + 0.001));
      const k = 1 + Math.min(1.5, l * 0.11);
      this.S.set(d.s / Math.sqrt(k), d.s * k, d.s / Math.sqrt(k));
      this.mesh.setMatrixAt(n, this.M.compose(d.p, this.Q, this.S));
      this.mesh.setColorAt(n, d.c);
      n++;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }
}

/** Swept trail behind a blade. */
export class Ribbon {
  mesh: THREE.Mesh;
  private s: { a: THREE.Vector3; b: THREE.Vector3; t: number }[] = [];
  private pos;
  private at;
  private n = 180;
  col = new THREE.Color(2.2, 1.7, 0.9);
  life = 0.2;
  constructor() {
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(this.n * 6), 3);
    this.at = new THREE.BufferAttribute(new Float32Array(this.n * 4), 2);
    g.setAttribute('position', this.pos);
    g.setAttribute('aT', this.at);
    const ix: number[] = [];
    for (let i = 0; i < this.n - 1; i++) {
      const a = i * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, ribbonMat(this.col));
    this.mesh.frustumCulled = false;
    this.mesh.layers.set(LAYER.FX);
    this.mesh.renderOrder = 11;
  }
  reset() {
    this.s.length = 0;
  }
  /** `brk` hides the segment joining this sample to the previous swing. */
  push(a: THREE.Vector3, b: THREE.Vector3, brk = false) {
    if (brk && this.s.length) {
      this.s.push({ a: this.s[this.s.length - 1].b.clone(), b: this.s[this.s.length - 1].b.clone(), t: 9 });
      this.s.push({ a: b.clone(), b: b.clone(), t: 9 });
    }
    this.s.push({ a: a.clone(), b: b.clone(), t: 0 });
    while (this.s.length > this.n) this.s.shift();
  }
  update(dt: number) {
    for (const s of this.s) s.t += dt;
    while (this.s.length && this.s[0].t > this.life) this.s.shift();
    const n = this.s.length;
    for (let i = 0; i < n; i++) {
      const s = this.s[i],
        k = Math.min(1, s.t / this.life);
      this.pos.setXYZ(i * 2, s.a.x, s.a.y, s.a.z);
      this.pos.setXYZ(i * 2 + 1, s.b.x, s.b.y, s.b.z);
      this.at.setXY(i * 2, k, 0);
      this.at.setXY(i * 2 + 1, k, 1);
    }
    this.mesh.geometry.setDrawRange(0, Math.max(0, (n - 1) * 6));
    this.mesh.visible = n > 1;
    this.pos.needsUpdate = this.at.needsUpdate = true;
  }
}

const discGeo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
const stripGeo = new THREE.PlaneGeometry(2, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
const beamGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
export interface Disc {
  m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  t: number;
  dur: number;
  kind: number;
  manual: boolean;
  follow?: THREE.Vector3;
}
export interface Laser {
  m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  a: THREE.Vector3;
  b: THREE.Vector3;
  k: number;
}
interface Flash {
  p: THREE.Vector3;
  c: THREE.Vector3;
  r: number;
  t: number;
  dur: number;
}

/** A light asked for this frame. */
interface Req {
  p: THREE.Vector3;
  c: THREE.Vector3;
  r: number;
  w: number;
  /** Whether it may throw shadows. */
  cast: boolean;
}
/** A light with a shadow: number in uLP, or LAMP_ID and up for a lamp of the map, distance, and strength of the shadow. */
interface Seat {
  p: THREE.Vector3;
  r: number;
  id: number;
  d: number;
  s: number;
}

export class Fx {
  group = new THREE.Group();
  parts: Particles;
  splat: SplatMap;
  goo: Goo;
  slashes: Slashes;
  zaps: Zaps;
  chunks: Chunks;
  orbs: Orbs;
  private discs: Disc[] = [];
  /** Finished effects wait here to be used again, one shelf per kind of material. */
  private shelf: Record<string, FxMesh[]> = {};
  private flashes: Flash[] = [];
  private rip: THREE.Vector4[] = [];
  private req: Req[] = [];
  private seats: (Seat | null)[] = Array.from({ length: MAX_CASTERS }, () => null);
  /** The fixed lamps of the map, and the middle of the picture. Only used to choose which ones throw shadows. */
  lamps: { pos: THREE.Vector3; r: number }[] = [];
  eye = new THREE.Vector3();
  constructor(mobile: boolean) {
    this.splat = new SplatMap(mobile ? 1024 : 2048);
    this.parts = new Particles(mobile ? 900 : 1900);
    this.goo = new Goo(this, mobile ? 180 : 300);
    this.slashes = new Slashes(mobile ? 14 : 22, () => G.uView.value);
    this.zaps = new Zaps(mobile ? 10 : 18, () => G.uView.value);
    this.chunks = new Chunks(mobile ? 50 : 110, mobile ? 44 : 90);
    this.orbs = new Orbs(mobile ? 40 : 72);
    this.group.add(this.parts.mesh, this.orbs.mesh, this.goo.mesh, this.slashes.group, this.zaps.group, this.chunks.group);
  }
  ripple(x: number, z: number, s: number) {
    this.rip.push(new THREE.Vector4(x, z, 0, Math.min(1.6, s)));
    if (this.rip.length > MAX_RIPPLES) this.rip.shift();
  }
  splash(x: number, z: number, s: number) {
    this.ripple(x, z, s);
    this.parts.burst(Math.ceil(7 * s), new THREE.Vector3(x, WATER_Y + 0.03, z), 1.3 * s, 2.6 * s, {
      grav: 9,
      life: 0.5,
      s0: 0.06,
      s1: 0.03,
      r: 0.6,
      g: 0.85,
      b: 0.9,
      add: 0.5,
      a: 0.9,
    });
  }
  disc(
    kind: number,
    p: THREE.Vector3,
    r: number,
    dur: number,
    c: THREE.Color,
    o: { arc?: number; ang?: number; manual?: boolean; follow?: THREE.Vector3; len?: number } = {},
  ) {
    const strip = kind === DISC.STRIP,
      m = this.take('disc', () => discMat(0)),
      u = m.material.uniforms;
    m.geometry = strip ? stripGeo : discGeo;
    u.uKind.value = kind;
    u.uK.value = 0;
    m.position.set(p.x, Math.max(heightAt(p.x, p.z), WATER_Y) + 0.05, p.z);
    if (strip) m.scale.set(r, 1, o.len ?? 5);
    else m.scale.setScalar(r);
    m.rotation.y = o.ang ?? 0;
    // Rings are additive, so a pile of them in one spot would wash out the fighters.
    const near =
      kind === DISC.WAVE || kind === DISC.RING
        ? this.discs.filter((d) => d.kind === kind && d.t < 0.3 && d.m.position.distanceTo(p) < r).length
        : 0;
    u.uCol.value = near ? c.clone().multiplyScalar(1 / (1 + near * 0.8)) : c;
    u.uSeed.value = rnd(99);
    u.uArc.value = o.arc ?? 4;
    u.uRad.value = strip ? (o.len ?? 5) : r;
    m.layers.set(LAYER.FX);
    m.renderOrder =
      // What an enemy is about to do is drawn on top of everything the heroes throw around
      kind === DISC.DANGER || kind === DISC.STRIP || (kind === DISC.RING && o.manual)
        ? 13
        : kind === DISC.CRACK || kind === DISC.SCORCH || kind === DISC.SWIRL || kind === DISC.SHADOW || kind === DISC.GASH
          ? 1
          : (kind >= DISC.POISON && kind <= DISC.BUBBLE) || kind === DISC.INK
            ? 2
            : 3;
    m.frustumCulled = false;
    this.group.add(m);
    const d: Disc = { m, t: 0, dur, kind, manual: !!o.manual, follow: o.follow };
    this.discs.push(d);
    return d;
  }
  endDisc(d: Disc, fade = 0.3) {
    d.t = Math.max(d.t, 0);
    d.dur = Math.min(d.dur, d.t + fade);
  }
  laser(col: THREE.Color, w: number): Laser {
    const m = this.take('laser', laserMat);
    m.geometry = beamGeo;
    m.material.uniforms.uK.value = 1;
    m.material.uniforms.uCol.value = col;
    m.material.uniforms.uW.value = w;
    m.layers.set(LAYER.FX);
    m.renderOrder = 6;
    m.frustumCulled = false;
    this.group.add(m);
    return { m, a: m.material.uniforms.uA.value, b: m.material.uniforms.uB.value, k: 1 };
  }
  drop(o: { m: FxMesh }) {
    if (!o.m.parent) return;
    o.m.removeFromParent();
    (this.shelf[o.m.userData.shelf as string] ??= []).push(o.m);
  }
  private take(shelf: string, make: () => THREE.ShaderMaterial): FxMesh {
    const m = this.shelf[shelf]?.pop() ?? new THREE.Mesh(beamGeo, make());
    m.userData.shelf = shelf;
    m.position.set(0, 0, 0);
    m.rotation.set(0, 0, 0);
    m.scale.set(1, 1, 1);
    m.visible = true;
    return m;
  }
  flash(p: THREE.Vector3, r: number, dur: number, c: [number, number, number]) {
    const near = this.flashes.filter((f) => f.t < 0.25 && f.p.distanceTo(p) < r * 0.6).length;
    this.flashes.push({ p: p.clone(), c: new THREE.Vector3(...c).multiplyScalar(1 / (1 + near)), r, t: 0, dur });
    if (this.flashes.length > 12) this.flashes.shift();
  }
  /** Ask for a light this frame. The strongest requests win the uniform slots. */
  light(p: THREE.Vector3, r: number, c: THREE.Vector3, w: number, cast = true) {
    // Loot far outside the picture must not take the place of what can be seen
    if (Math.hypot(p.x - this.eye.x, p.z - this.eye.z) < 19 + r) this.req.push({ p, c, r, w, cast });
  }
  beam(c: THREE.Color) {
    const m = this.take('beam', beamMat);
    m.material.uniforms.uK.value = 1;
    m.material.uniforms.uCol.value = c;
    m.layers.set(LAYER.FX);
    m.renderOrder = 4;
    m.frustumCulled = false;
    this.group.add(m);
    return m;
  }
  update(dt: number) {
    this.goo.update(dt);
    this.slashes.update(dt);
    this.zaps.update(dt);
    this.chunks.ground.copy(G.uStoneB.value).lerp(G.uDirtA.value, 0.45);
    this.chunks.update(dt);
    this.parts.update(dt);
    this.orbs.update(dt);
    this.discs = this.discs.filter((d) => {
      d.t += dt;
      if (d.t >= d.dur) {
        this.drop(d);
        return false;
      }
      if (d.follow) d.m.position.set(d.follow.x, Math.max(heightAt(d.follow.x, d.follow.z), WATER_Y) + 0.05, d.follow.z);
      if (!d.manual) d.m.material.uniforms.uK.value = LASTING.has(d.kind) ? Math.min(1, d.t * 5, (d.dur - d.t) * 3) : d.t / d.dur;
      return true;
    });
    this.rip = this.rip.filter((r) => (r.z += dt) < 2.4);
    G.uRip.value.forEach((v, i) => {
      const r = this.rip[i];
      if (r) v.copy(r);
      else v.set(0, 0, 0, 0);
    });
    this.flashes = this.flashes.filter((f) => {
      f.t += dt;
      const k = 1 - f.t / f.dur;
      if (k <= 0) return false;
      this.req.push({ p: f.p, c: f.c.clone().multiplyScalar(k * k), r: f.r, w: 50 * k, cast: true });
      return true;
    });
    this.req.sort((a, b) => b.w - a.w);
    this.req.length = Math.min(this.req.length, MAX_LIGHTS);
    for (let i = 0; i < MAX_LIGHTS; i++) {
      const q = this.req[i];
      if (q) {
        G.uLP.value[i].set(q.p.x, q.p.y, q.p.z, q.r);
        G.uLC.value[i].copy(q.c);
      } else {
        G.uLP.value[i].set(0, -99, 0, 0.001);
        G.uLC.value[i].set(0, 0, 0);
      }
    }
    this.seat(dt);
    this.req.length = 0;
  }
  /**
   * Choose the few lights that throw shadows, the nearest ones. A shadow gets fainter as the next light in line comes as
   * near as its own, and has faded away before the two trade places, so nothing blinks while you run.
   */
  private seat(dt: number) {
    const t = this.eye,
      list: Seat[] = [];
    this.req.forEach((q, i) => {
      // Something that flares up in a fight counts as nearer than it is
      if (q.cast && q.p.y < 40) list.push({ p: q.p, r: q.r, id: i, d: q.p.distanceTo(t) - (q.w > 12 ? 5 : 0), s: 0 });
    });
    this.lamps.forEach((l, i) => {
      const d = l.pos.distanceTo(t);
      if (d < 16) list.push({ p: l.pos, r: l.r, id: LAMP_ID + i, d, s: 0 });
    });
    list.sort((a, b) => a.d - b.d);
    const n = G.uLamps.value,
      lim = Math.min(16, list[n]?.d ?? 16),
      first = list.slice(0, n);
    const same = (a: Seat, b: Seat) => (a.id >= LAMP_ID || b.id >= LAMP_ID ? a.id === b.id : a.p.distanceToSquared(b.p) < 0.8);
    this.seats = this.seats.map((o, i) => {
      const q = i < n && o && list.find((c) => same(c, o));
      if (!q) return null;
      list.splice(list.indexOf(q), 1);
      const k = first.indexOf(q),
        want = k < 0 ? 0 : clamp((lim - q.d) / 2, 0, 1);
      if (k >= 0) first.splice(k, 1);
      q.s = o.s + clamp(want - o.s, -dt * 3, dt * 3);
      return k < 0 && q.s < 0.01 ? null : { ...q, p: q.id < LAMP_ID ? q.p.clone() : q.p };
    });
    for (let i = 0; i < n; i++) if (!this.seats[i]) this.seats[i] = first.shift() ?? null;
    this.seats.forEach((q, i) => {
      if (q) G.uSP.value[i].set(q.p.x, q.p.y, q.p.z, q.r);
      G.uSeat.value.setComponent(i, q ? q.id : -1);
      G.uLS.value.setComponent(i, q && i < n ? q.s : 0);
    });
  }
  /** One of each effect, for Pipeline.warm(). */
  samples(at: THREE.Vector3) {
    const c = new THREE.Color(1, 1, 1);
    const own = [this.disc(DISC.WAVE, at, 1, 0.01, c), this.disc(DISC.STRIP, at, 1, 0.01, c)];
    this.parts.add({ x: at.x, y: at.y, z: at.z, life: 1 });
    this.orbs.add({ kind: 0, x: at.x, y: at.y, z: at.z, size: 0.1, col: c });
    this.goo.spray(at, 1, c, 0, 0);
    this.splat.add(at.x, at.z, 0.01, c);
    const l = this.laser(c, 0.1),
      b = this.beam(c);
    l.b.copy(at).setY(1);
    this.parts.update(0.001);
    this.orbs.update(0.001);
    this.goo.update(0.001);
    return () => {
      this.drop(l);
      this.drop({ m: b });
      this.parts.clear();
      this.orbs.clear();
      this.goo.clear();
      this.splat.clear();
      // Only what was made here: the place itself may already have discs that should stay.
      own.forEach((d) => this.drop(d));
      this.discs = this.discs.filter((d) => !own.includes(d));
    };
  }
  /** A one-off mesh for an attack. It goes with the place if the attack is cut off before it cleans up. */
  loose(m: THREE.Mesh) {
    m.userData.loose = true;
    this.group.add(m);
  }
  /** Take away what a cut-off job or attack left behind. Only when nothing alive holds an effect any more. */
  sweep() {
    for (const o of [...this.group.children] as FxMesh[]) {
      if (o.userData.shelf) this.drop({ m: o });
      else if (o.userData.loose) {
        o.removeFromParent();
        o.material?.dispose();
      }
    }
  }
  reset() {
    this.discs.forEach((d) => this.drop(d));
    this.discs = [];
    this.flashes = [];
    this.rip = [];
    this.slashes.clear();
    this.zaps.clear();
    this.chunks.clear();
    this.orbs.clear();
    this.splat.clear();
  }
  /** Air life that gives each place its mood. */
  ambient(kind: string, dt: number, c: THREE.Vector3, n: number) {
    const p = this.parts,
      on = (rate: number) => Math.random() < dt * rate * n,
      x = () => c.x + rnd(-10, 10),
      z = () => c.z + rnd(-10, 10);
    if (kind === 'pollen' || kind === 'town') {
      if (on(16))
        p.add({
          x: x(),
          y: rnd(0.4, 4.5),
          z: z(),
          vx: 0.25,
          vy: rnd(-0.12, 0.1),
          sway: 0.35,
          life: rnd(3, 6),
          s0: 0.045,
          s1: 0.045,
          r: 1.9,
          g: 1.45,
          b: 0.7,
          a: 0.75,
        });
      if (on(3)) {
        const a = rnd(6.28),
          d = rnd(6, 13);
        p.add({
          x: c.x + Math.cos(a) * d,
          y: rnd(0.3, 1.6),
          z: c.z + Math.sin(a) * d,
          vy: 0.12,
          sway: 0.9,
          life: rnd(2.5, 5),
          s0: 0.08,
          s1: 0.08,
          ...(kind === 'town' ? { r: 2.6, g: 1.7, b: 0.6 } : { r: 0.9, g: 2.6, b: 0.8 }),
        });
      }
      if (kind === 'pollen' && on(3.4))
        p.add({
          x: x(),
          y: rnd(5, 7),
          z: z(),
          vx: 0.6,
          vy: -0.75,
          sway: 1.1,
          spin: rnd(-4, 4),
          rot: rnd(6),
          life: 9,
          s0: 0.16,
          s1: 0.16,
          shape: SHAPE.LEAF,
          add: 0,
          ...(Math.random() < 0.5 ? { r: 0.62, g: 0.3, b: 0.05 } : { r: 0.32, g: 0.42, b: 0.07 }),
          ground: true,
        });
    } else if (kind === 'spore') {
      if (on(26))
        p.add({
          x: x(),
          y: rnd(0.1, 1.5),
          z: z(),
          vy: rnd(0.15, 0.5),
          sway: 0.5,
          life: rnd(3, 6),
          s0: rnd(0.04, 0.09),
          s1: 0.03,
          ...(Math.random() < 0.6 ? { r: 1.6, g: 0.7, b: 2.4 } : { r: 0.4, g: 2.0, b: 1.8 }),
          a: 0.8,
        });
      if (on(1.3))
        p.add({ x: x(), y: 0.5, z: z(), vx: 0.25, life: 7, s0: 3, s1: 5, shape: SHAPE.PUFF, add: 0.4, r: 0.09, g: 0.08, b: 0.14, a: 0.35 });
    } else if (kind === 'mist') {
      if (on(2.6))
        p.add({
          x: x(),
          y: rnd(0.2, 0.7),
          z: z(),
          vx: 0.35,
          vz: 0.1,
          life: 8,
          s0: 3.2,
          s1: 5.5,
          shape: SHAPE.PUFF,
          add: 0.45,
          r: 0.05,
          g: 0.07,
          b: 0.12,
          a: 0.2,
        });
      if (on(2.4)) {
        const a = rnd(6.28),
          d = rnd(5, 14);
        p.add({
          x: c.x + Math.cos(a) * d,
          y: rnd(0.4, 1.6),
          z: c.z + Math.sin(a) * d,
          vy: 0.2,
          sway: 1.2,
          life: rnd(2, 5),
          s0: 0.13,
          s1: 0.05,
          r: 0.5,
          g: 1.3,
          b: 2.6,
        });
      }
    } else if (kind === 'ember') {
      if (on(34))
        p.add({
          x: x(),
          y: rnd(0, 1),
          z: z(),
          vx: rnd(-0.3, 0.6),
          vy: rnd(0.7, 2.2),
          sway: 0.8,
          life: rnd(1.5, 3.5),
          s0: rnd(0.04, 0.09),
          s1: 0.02,
          r: 3.4,
          g: 1.1,
          b: 0.2,
        });
      if (on(6))
        p.add({ x: x(), y: 6, z: z(), vx: 0.4, vy: -0.7, sway: 0.6, life: 7, s0: 0.06, s1: 0.06, add: 0, r: 0.16, g: 0.14, b: 0.14 });
    } else if (kind === 'snow') {
      if (on(70))
        p.add({
          x: x(),
          y: rnd(3, 7),
          z: z(),
          vx: 0.7,
          vy: rnd(-1.4, -0.7),
          sway: 0.7,
          life: 7,
          s0: rnd(0.05, 0.1),
          s1: 0.05,
          add: 0,
          r: 0.75,
          g: 0.85,
          b: 0.95,
          a: 0.85,
          ground: true,
        });
      if (on(1.4))
        p.add({
          x: x(),
          y: 0.3,
          z: z(),
          vx: 2.4,
          vz: 0.5,
          life: 4,
          s0: 2,
          s1: 4.5,
          shape: SHAPE.PUFF,
          add: 0.3,
          r: 0.2,
          g: 0.25,
          b: 0.3,
          a: 0.22,
        });
    } else if (kind === 'sea') {
      if (on(15))
        p.add({
          x: x(),
          y: 0.1,
          z: z(),
          vy: rnd(0.5, 1.2),
          sway: 0.6,
          life: rnd(2, 4),
          s0: rnd(0.04, 0.1),
          s1: 0.09,
          r: 0.35,
          g: 1.1,
          b: 1.2,
          a: 0.6,
        });
      if (on(7))
        p.add({ x: x(), y: rnd(0.5, 3), z: z(), vx: 0.2, sway: 0.5, life: rnd(3, 6), s0: 0.05, s1: 0.03, r: 0.4, g: 1.9, b: 1.5, a: 0.7 });
    } else if (kind === 'dust') {
      if (on(30))
        p.add({
          x: x(),
          y: rnd(0.1, 2.2),
          z: z(),
          vx: rnd(1.2, 2.6),
          vz: rnd(-0.6, 0.1),
          sway: 0.3,
          life: rnd(2, 4),
          s0: 0.05,
          s1: 0.03,
          r: 1.2,
          g: 0.85,
          b: 0.4,
          a: 0.6,
        });
      if (on(1.6))
        p.add({
          x: x(),
          y: 0.4,
          z: z(),
          vx: 2.6,
          vz: -0.5,
          life: 4.5,
          s0: 2,
          s1: 5,
          shape: SHAPE.PUFF,
          add: 0.25,
          r: 0.26,
          g: 0.18,
          b: 0.09,
          a: 0.2,
        });
    } else if (kind === 'storm') {
      if (on(30))
        p.add({
          x: x(),
          y: rnd(0.4, 5),
          z: z(),
          vx: rnd(4, 7),
          vy: rnd(-0.6, 0.2),
          vz: rnd(-1.8, -0.8),
          life: rnd(1.2, 2.2),
          s0: 0.05,
          s1: 0.03,
          r: 0.7,
          g: 0.9,
          b: 1.4,
          a: 0.55,
        });
      if (on(1.6))
        p.add({
          x: x(),
          y: rnd(0, 0.8),
          z: z(),
          vx: 3,
          vz: -0.8,
          life: 4,
          s0: 2.5,
          s1: 5,
          shape: SHAPE.PUFF,
          add: 0.3,
          r: 0.12,
          g: 0.14,
          b: 0.2,
          a: 0.3,
        });
    } else if (kind === 'gold') {
      if (on(20))
        p.add({
          x: x(),
          y: rnd(0.2, 4.5),
          z: z(),
          vy: rnd(-0.25, 0.12),
          sway: 0.4,
          life: rnd(3, 6),
          s0: 0.05,
          s1: 0.03,
          r: 2.0,
          g: 1.35,
          b: 0.5,
          a: 0.6,
        });
      if (on(1.2))
        p.add({
          x: x(),
          y: rnd(0.2, 0.8),
          z: z(),
          life: 6,
          s0: 2.4,
          s1: 4.6,
          shape: SHAPE.PUFF,
          add: 0.2,
          r: 0.05,
          g: 0.04,
          b: 0.07,
          a: 0.4,
        });
    } else if (kind === 'void') {
      if (on(24))
        p.add({
          x: x(),
          y: rnd(-1, 0.6),
          z: z(),
          vy: rnd(0.4, 1.3),
          life: rnd(2, 4),
          s0: rnd(0.04, 0.1),
          s1: 0.02,
          ...(Math.random() < 0.7 ? { r: 1.5, g: 0.35, b: 2.8 } : { r: 2.6, g: 0.4, b: 1.2 }),
        });
      if (on(1.2))
        p.add({ x: x(), y: rnd(0.2, 1), z: z(), life: 6, s0: 2, s1: 4.5, shape: SHAPE.PUFF, add: 0.2, r: 0.05, g: 0.02, b: 0.09, a: 0.45 });
    }
  }
}
