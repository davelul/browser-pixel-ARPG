import * as THREE from 'three';
import { G, LAYER, WATER_Y } from './globals';
import { NOISE } from './shaders';

const QUAD_VS = `out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;

const VOL_FS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o;
uniform highp sampler2D uDepth,uShadowMap; uniform mat4 uInvVP,uShadowMat; uniform vec3 uView; uniform float uTime,uSteps; ${NOISE}
void main(){
  float z=texture(uDepth,vUv).r; vec4 h=uInvVP*vec4(vUv*2.-1.,z*2.-1.,1.); vec3 P=h.xyz/h.w;
  float len=min((7.5-P.y)/uView.y,15.); float st=len/uSteps; float j=bayer4(gl_FragCoord.xy); float s=0.;
  for(float i=0.;i<uSteps;i++){ vec3 p=P+uView*(i+j)*st; vec3 c=(uShadowMat*vec4(p,1.)).xyz*.5+.5;
    float l=step(c.z-.001,texture(uShadowMap,c.xy).r);
    if(c.x<0.||c.y<0.||c.x>1.||c.y>1.) l=.25;
    float dust=.55+.9*noise(vec2(p.x*.5+p.z*.5-uTime*.12,p.y*.9-p.x*.3+uTime*.05));
    s+=l*dust*exp(-max(p.y,0.)*.10); }
  o=vec4(s/uSteps*min(1.,len/9.)); }`;

const BLUR_FS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uD; uniform float uThr;
void main(){ vec3 c=vec3(0); float w[5]=float[](.227,.194,.121,.054,.016);
  for(int i=-4;i<=4;i++){ vec3 t=texture(uT,vUv+uD*float(i)).rgb; if(uThr>0.){ float m=max(t.r,max(t.g,t.b)); t*=min(1.,max(0.,m-uThr)/max(m,.001)); t=min(t,vec3(6.)); } c+=t*w[abs(i)]; }
  o=vec4(c,1.); }`;

const COMP_FS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uCol,uNrm,uFx,uVol,uB1,uB2,uB3; uniform highp sampler2D uDepth; uniform vec2 uRes,uPix; uniform vec3 uShaft,uLoTint,uHiTint; uniform float uRange,uHurt,uTime,uLow,uFade,uExp,uSat,uVig,uFlashW; uniform vec4 uShock; ${NOISE}
float D(vec2 u){ return texture(uDepth,u).r*uRange; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec2 e=1./uRes,uv=vUv;
  if(uShock.w>0.){ vec2 d=(vUv-uShock.xy)*uRes/uRes.y; d.y*=1.7; float l=length(d); float w=(l-uShock.z)*11.; uv-=d/(l+.001)*exp(-w*w)*uShock.w*.03/vec2(uRes.x/uRes.y,1.7); uv=(floor(uv*uRes)+.5)/uRes; }
  vec3 c=texture(uCol,uv).rgb; vec4 n=texture(uNrm,uv); float z=D(uv);
  if(n.a>.1){
    float dark=0.,hi=0.; vec3 N=n.rgb*2.-1.;
    for(int i=0;i<4;i++){ vec2 q=uv+vec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0)*e; float dz=D(q)-z; dark=max(dark,smoothstep(.16,.3,dz));
      vec4 m=texture(uNrm,q); vec3 M=m.rgb*2.-1.; float df=dot(N-M,vec3(.45,.8,.4)); if(abs(dz)<.14&&m.a>.1) hi=max(hi,step(.22,df)*step(dot(N,M),.86)); }
    c*=1.-dark*.66*n.a; c*=1.+hi*.5*(1.-dark)*n.a;
  }
  vec4 fx=texture(uFx,uv); c=c*(1.-clamp(fx.a,0.,1.))+min(fx.rgb,vec3(1.9));
  // Half-size shafts: four bilinear taps average the 4x4 dither pattern away.
  vec2 ve=1./vec2(textureSize(uVol,0)),vc=floor(uv/ve+.5)*ve; float v=(texture(uVol,vc+vec2(-ve.x,-ve.y)).r+texture(uVol,vc+vec2(ve.x,-ve.y)).r+texture(uVol,vc+vec2(-ve.x,ve.y)).r+texture(uVol,vc+ve).r)*.25;
  float bd=bayer4(gl_FragCoord.xy+uPix)-.47;
  v=smoothstep(.42,1.05,v); v=floor(v*22.+.5+bd*.8)/22.;
  c=c*(1.-v*.16)+uShaft*v;
  c+=texture(uB1,uv).rgb*.22+texture(uB2,uv).rgb*.22+texture(uB3,uv).rgb*.24;
  c=aces(c*.92*uExp);
  float l=dot(c,vec3(.3,.59,.11));
  c=mix(c,c*uLoTint,(1.-smoothstep(.0,.35,l))*.7); c=mix(c,c*uHiTint,smoothstep(.4,.9,l));
  c=mix(vec3(l),c,uSat-uLow*.75);
  vec2 q=vUv-.5; float vg=smoothstep(.85,.28,length(q*vec2(.95,1.05))); c*=mix(uVig,1.,vg);
  c=mix(c,vec3(.55,.03,.05),uHurt*smoothstep(.2,.75,length(q))*.8);
  c=mix(c,vec3(1.,.97,.9),uFlashW);
  c=pow(c,vec3(1./2.2)); c*=1.-uFade; c=floor(c*42.+.5+bd*.55)/42.;
  o=vec4(c,1.); }`;

const UP_FS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uLow,uOff; uniform float uScale;
void main(){ vec2 px=gl_FragCoord.xy/uScale+1.+uOff; o=vec4(texture(uT,(floor(px)+.5)/uLow).rgb,1.); }`;

const quadGeo = new THREE.BufferGeometry();
quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

export interface Grade {
  shaft: [number, number, number];
  lo: [number, number, number];
  hi: [number, number, number];
  exp: number;
  sat: number;
  vig: number;
}
export const PITCH = THREE.MathUtils.degToRad(36),
  YAW = Math.PI / 4;
/** Art lines across the short side of the screen: coarse, medium, fine, ultra. */
export const LINES = [300, 400, 560, 760];

export class Pipeline {
  renderer: THREE.WebGLRenderer;
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 90);
  private rcam = new THREE.OrthographicCamera();
  private sun = new THREE.OrthographicCamera(-20, 20, 20, -20, 1, 90);
  private main!: THREE.WebGLRenderTarget;
  private refl!: THREE.WebGLRenderTarget;
  private fx!: THREE.WebGLRenderTarget;
  private vol!: THREE.WebGLRenderTarget;
  private out!: THREE.WebGLRenderTarget;
  private b: THREE.WebGLRenderTarget[] = [];
  private shadow!: THREE.WebGLRenderTarget;
  private qs = new THREE.Scene();
  private qc = new THREE.OrthographicCamera();
  private qm: THREE.Mesh;
  private mVol;
  private mBlur;
  private mComp;
  private mUp;
  lowW = 0;
  lowH = 0;
  scale = 3;
  ppm = 48;
  private basePpm = 48;
  right = new THREE.Vector3();
  up = new THREE.Vector3();
  view = new THREE.Vector3();
  target = new THREE.Vector3();
  shake = new THREE.Vector2();
  shock = new THREE.Vector4();
  hurt = 0;
  low = 0;
  fade = 0;
  flash = 0;
  /** Player settings: overall exposure, and how strong full-screen flashes may be. */
  bright = 1;
  flashMax = 1;
  private exp = 1;
  zoom = 1;
  pitch = PITCH;
  yaw = YAW;
  reflect = true;
  private mirrored = false;
  quality = 2;
  lines = 2;
  private frame = 0;
  private size = '';
  private kept = new WeakSet<object>();
  private casters: { m: THREE.Mesh; k: THREE.Material | THREE.Material[] }[] = [];
  canvas: HTMLCanvasElement;

  constructor(
    canvas: HTMLCanvasElement,
    private mobile: boolean,
  ) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.autoClear = false;
    // Asking for the compile log makes the page wait for the driver, one shader at a time.
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.axes();
    this.makeShadow(mobile ? 1536 : 2048);
    this.sun.layers.set(LAYER.SHADOW);
    this.rcam.matrixAutoUpdate = false;
    this.rcam.matrixWorldAutoUpdate = false;
    const q = (fs: string, u: Record<string, THREE.IUniform>) =>
      new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        vertexShader: QUAD_VS,
        fragmentShader: fs,
        uniforms: u,
        depthTest: false,
        depthWrite: false,
      });
    const v3 = () => ({ value: new THREE.Vector3(1, 1, 1) });
    this.mVol = q(VOL_FS, {
      uDepth: G.uDepth,
      uShadowMap: G.uShadowMap,
      uInvVP: { value: new THREE.Matrix4() },
      uShadowMat: G.uShadowMat,
      uView: G.uView,
      uTime: G.uTime,
      uSteps: { value: mobile ? 14 : 22 },
    });
    this.mBlur = q(BLUR_FS, { uT: { value: null }, uD: { value: new THREE.Vector2() }, uThr: { value: 0 } });
    this.mComp = q(COMP_FS, {
      uCol: { value: null },
      uNrm: { value: null },
      uFx: { value: null },
      uVol: { value: null },
      uB1: { value: null },
      uB2: { value: null },
      uB3: { value: null },
      uDepth: G.uDepth,
      uRes: G.uRes,
      uPix: G.uPix,
      uShaft: v3(),
      uLoTint: v3(),
      uHiTint: v3(),
      uRange: { value: 89.9 },
      uHurt: { value: 0 },
      uTime: G.uTime,
      uLow: { value: 0 },
      uFade: { value: 0 },
      uExp: { value: 1 },
      uSat: { value: 1.16 },
      uVig: { value: 0.42 },
      uFlashW: { value: 0 },
      uShock: { value: this.shock },
    });
    this.mUp = q(UP_FS, {
      uT: { value: null },
      uLow: { value: new THREE.Vector2() },
      uOff: { value: new THREE.Vector2() },
      uScale: { value: 1 },
    });
    this.qm = new THREE.Mesh(quadGeo, this.mUp);
    this.qm.frustumCulled = false;
    this.qs.add(this.qm);
    this.resize();
  }

  private makeShadow(n: number) {
    this.shadow?.dispose();
    this.shadow = new THREE.WebGLRenderTarget(n, n, {
      depthTexture: new THREE.DepthTexture(n, n, THREE.UnsignedIntType),
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    });
    G.uShadowMap.value = this.shadow.depthTexture;
    G.uShadowPx.value = 1 / n;
  }

  grade(g: Grade) {
    const u = this.mComp.uniforms;
    u.uShaft.value.set(...g.shaft);
    u.uLoTint.value.set(...g.lo);
    u.uHiTint.value.set(...g.hi);
    this.exp = g.exp;
    u.uSat.value = g.sat;
    u.uVig.value = g.vig;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.max(2, Math.round(window.innerWidth * dpr)),
      h = Math.max(2, Math.round(window.innerHeight * dpr));
    // iOS fires resize for every wobble of its toolbars. New buffers are only needed for a new size.
    const size = `${w}x${h}x${this.lines}x${this.quality}`;
    if (size === this.size) return;
    this.size = size;
    const portrait = h > w * 1.1,
      short = Math.min(w, h);
    this.scale = Math.max(1, Math.round(short / LINES[this.lines]));
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.lowW = Math.ceil(w / this.scale) + 3;
    this.lowH = Math.ceil(h / this.scale) + 3;
    this.basePpm = Math.max(14, Math.round(short / this.scale / (portrait ? 9.4 : 10.6)));
    const L = this.lowW,
      H = this.lowH,
      N = THREE.NearestFilter,
      F = THREE.HalfFloatType;
    [this.main, this.refl, this.fx, this.vol, this.out, ...this.b].forEach((t) => t?.dispose());
    const rt = (a: number, b: number, o: THREE.RenderTargetOptions = {}) =>
      new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), {
        minFilter: N,
        magFilter: N,
        type: F,
        depthBuffer: false,
        ...o,
      });
    const dt = new THREE.DepthTexture(L, H, THREE.UnsignedIntType);
    this.main = rt(L, H, { count: 2, depthBuffer: true, depthTexture: dt });
    this.main.textures[1].type = THREE.UnsignedByteType;
    const rs = this.quality > 1 ? 1 : 2;
    this.refl = rt(L / rs, H / rs, { depthBuffer: true });
    this.fx = rt(L, H);
    this.out = rt(L, H, { type: THREE.UnsignedByteType });
    const lin = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const;
    this.vol = rt(L / 2, H / 2, { ...lin, format: THREE.RedFormat });
    this.b = [2, 2, 4, 4, 8, 8].map((d) => rt(L / d, H / d, lin));
    G.uDepth.value = dt;
    G.uRefl.value = this.refl.texture;
    G.uRes.value.set(L, H);
  }

  private axes() {
    const { pitch: p, yaw: y } = this;
    this.view.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p));
    this.right.set(Math.cos(y), 0, -Math.sin(y));
    this.up.crossVectors(this.view, this.right);
    G.uView.value.copy(this.view);
  }

  /** Snap the camera to whole art-pixels; the remainder is applied when upscaling. */
  private place() {
    this.axes();
    const p = (this.ppm = this.basePpm * this.zoom),
      T = this.target;
    G.uPPM.value = p;
    const c = this.cam;
    c.right = this.lowW / 2 / p;
    c.left = -c.right;
    c.top = this.lowH / 2 / p;
    c.bottom = -c.top;
    c.updateProjectionMatrix();
    const a = T.dot(this.right) + this.shake.x / 48,
      b = T.dot(this.up) + this.shake.y / 48;
    const sa = Math.round(a * p),
      sb = Math.round(b * p);
    c.position
      .copy(this.right)
      .multiplyScalar(sa / p)
      .addScaledVector(this.up, sb / p)
      .addScaledVector(this.view, T.dot(this.view) + 42);
    c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(this.right, this.up, this.view));
    c.updateMatrixWorld();
    this.mUp.uniforms.uOff.value.set(a * p - sa, b * p - sb);
    G.uPix.value.set((sa % 64) + 128, (sb % 64) + 128);
    const m = new THREE.Vector3().copy(G.uHero.value).project(c);
    G.uHeroPx.value.set((m.x * 0.5 + 0.5) * this.lowW, (m.y * 0.5 + 0.5) * this.lowH, m.z * 0.5 + 0.5);
  }

  /** The shadow map travels with the camera in whole texels, so shadow edges never crawl. */
  private placeSun() {
    const s = this.sun,
      dir = G.uSunDir.value;
    s.position.copy(dir).multiplyScalar(45);
    s.up.set(0, 1, 0);
    s.lookAt(0, 0, 0);
    s.updateMatrixWorld();
    const t = new THREE.Vector3(this.target.x, 0, this.target.z).applyMatrix4(s.matrixWorldInverse),
      px = (s.right - s.left) * G.uShadowPx.value;
    const x = Math.round(t.x / px) * px,
      y = Math.round(t.y / px) * px;
    // Slide along the light as well, or the far ends of a big map would leave the depth range.
    s.position.add(new THREE.Vector3(x, y, t.z + 45).applyQuaternion(s.quaternion));
    s.updateMatrixWorld();
    G.uShadowMat.value.multiplyMatrices(s.projectionMatrix, s.matrixWorldInverse);
  }

  toScreen(p: THREE.Vector3, out: { x: number; y: number }) {
    const o = this.mUp.uniforms.uOff.value as THREE.Vector2;
    const d = new THREE.Vector3().copy(p).sub(this.cam.position),
      s = this.scale / this.cssRatio();
    out.x = (d.dot(this.right) * this.ppm + this.lowW / 2 - 1 - o.x) * s;
    out.y = window.innerHeight - (d.dot(this.up) * this.ppm + this.lowH / 2 - 1 - o.y) * s;
    return out;
  }
  cssRatio() {
    return this.canvas.width / window.innerWidth;
  }
  toGround(x: number, y: number, out: THREE.Vector3) {
    const r = this.cssRatio() / this.scale;
    const a = (x * r - this.lowW / 2 + 1) / this.ppm,
      b = ((window.innerHeight - y) * r - this.lowH / 2 + 1) / this.ppm;
    out.copy(this.cam.position).addScaledVector(this.right, a).addScaledVector(this.up, b);
    return out.addScaledVector(this.view, -out.y / this.view.y);
  }

  private pass(m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget | null) {
    this.qm.material = m;
    this.renderer.setRenderTarget(t);
    this.renderer.render(this.qs, this.qc);
  }

  render(scene: THREE.Scene) {
    const r = this.renderer;
    this.place();
    this.placeSun();
    this.frame++;
    scene.updateMatrixWorld();
    // --- sun shadow map
    const cast = this.casters;
    cast.length = 0;
    scene.traverseVisible((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.castShadow) {
        cast.push({ m, k: m.material });
        m.material = m.userData.depth;
      }
    });
    G.uBR.value.set(1, 0, 0).applyQuaternion(this.sun.quaternion);
    G.uBU.value.set(0, 1, 0).applyQuaternion(this.sun.quaternion);
    r.setRenderTarget(this.shadow);
    r.setClearColor(0, 1);
    r.clear();
    r.render(scene, this.sun);
    for (const { m, k } of cast) m.material = k;
    cast.length = 0;
    G.uBR.value.copy(this.right);
    G.uBU.value.copy(this.up);
    // --- planar reflection
    if (this.reflect && (this.quality > 0 || this.frame % 2)) {
      const R = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * WATER_Y, 0, 0, 1, 0, 0, 0, 0, 1);
      const c = this.rcam;
      c.projectionMatrix.copy(this.cam.projectionMatrix);
      c.projectionMatrixInverse.copy(this.cam.projectionMatrixInverse);
      c.matrixWorld.multiplyMatrices(R, this.cam.matrixWorld);
      c.matrixWorldInverse.copy(c.matrixWorld).invert();
      G.uClipY.value = WATER_Y - 0.04;
      G.uFxDepth.value = 0;
      r.setRenderTarget(this.refl);
      r.setClearColor(0, 0);
      r.clear();
      c.layers.set(LAYER.REFLECT);
      r.render(scene, c);
      c.layers.set(LAYER.FX);
      r.render(scene, c);
      G.uClipY.value = -100;
      G.uFxDepth.value = 1;
      this.mirrored = true;
    } else if (!this.reflect && this.mirrored) {
      // wet ground reads this texture too, so do not leave the last picture in it
      r.setRenderTarget(this.refl);
      r.setClearColor(0, 0);
      r.clear();
      this.mirrored = false;
    }
    // --- beauty + normals
    r.setRenderTarget(this.main);
    r.setClearColor(new THREE.Color().copy(G.uFog.value), 1);
    r.clear();
    this.cam.layers.set(LAYER.MAIN);
    this.cam.layers.enable(LAYER.REFLECT);
    r.render(scene, this.cam);
    // --- effects
    r.setRenderTarget(this.fx);
    r.setClearColor(0, 0);
    r.clear();
    this.cam.layers.set(LAYER.FX);
    r.render(scene, this.cam);
    // --- light shafts
    (this.mVol.uniforms.uInvVP.value as THREE.Matrix4).multiplyMatrices(this.cam.matrixWorld, this.cam.projectionMatrixInverse);
    this.pass(this.mVol, this.vol);
    // --- composite. Bloom reads scene and effects separately so neither pass needs a copy.
    const B = this.mBlur.uniforms,
      bl = (src: THREE.Texture, dst: THREE.WebGLRenderTarget, x: number, y: number, thr: number) => {
        B.uT.value = src;
        (B.uD.value as THREE.Vector2).set(x, y);
        B.uThr.value = thr;
        this.pass(this.mBlur, dst);
      };
    const b = this.b,
      L = this.lowW,
      H = this.lowH;
    bl(this.main.textures[0], b[1], 2 / L, 0, 1.15);
    this.mBlur.blending = THREE.AdditiveBlending;
    bl(this.fx.texture, b[1], 2 / L, 0, 0.35);
    this.mBlur.blending = THREE.NoBlending;
    bl(b[1].texture, b[0], 0, 2 / H, 0);
    bl(b[0].texture, b[3], 4 / L, 0, 0);
    bl(b[3].texture, b[2], 0, 4 / H, 0);
    bl(b[2].texture, b[5], 8 / L, 0, 0);
    bl(b[5].texture, b[4], 0, 8 / H, 0);
    const C = this.mComp.uniforms;
    C.uCol.value = this.main.textures[0];
    C.uNrm.value = this.main.textures[1];
    C.uFx.value = this.fx.texture;
    C.uVol.value = this.vol.texture;
    C.uB1.value = b[0].texture;
    C.uB2.value = b[2].texture;
    C.uB3.value = b[4].texture;
    C.uHurt.value = this.hurt;
    C.uLow.value = this.low;
    C.uFade.value = this.fade;
    C.uFlashW.value = this.flash * this.flashMax;
    C.uExp.value = this.exp * this.bright;
    this.pass(this.mComp, this.out);
    const u = this.mUp.uniforms;
    u.uT.value = this.out.texture;
    u.uLow.value.set(L, H);
    u.uScale.value = this.scale;
    this.pass(this.mUp, null);
    this.keep();
  }

  /**
   * three.js deletes a shader when the last material using it is disposed, so effects that come and go would be
   * compiled again in the middle of a fight. An extra reference keeps every shader for as long as the game runs.
   */
  private keep() {
    for (const p of this.renderer.info.programs ?? [])
      if (!this.kept.has(p)) {
        this.kept.add(p);
        (p as unknown as { usedTimes: number }).usedTimes++;
      }
  }
  /**
   * Draw one of everything a map can show while the screen is still black. Compiling and uploading then happens
   * during loading and never during a fight. All shaders are requested first, so the driver can work in parallel.
   */
  warm(scene: THREE.Scene, extra: THREE.Object3D) {
    const cull: THREE.Object3D[] = [],
      hidden: THREE.Object3D[] = [];
    scene.add(extra);
    scene.traverse((o) => {
      if (!o.visible) {
        o.visible = true;
        hidden.push(o);
      }
      if (o.frustumCulled) {
        o.frustumCulled = false;
        cull.push(o);
      }
    });
    this.renderer.setRenderTarget(this.main);
    this.renderer.compile(scene, this.cam);
    const was = this.fade;
    this.fade = 1;
    this.render(scene);
    this.fade = was;
    for (const o of cull) o.frustumCulled = true;
    for (const o of hidden) o.visible = false;
    extra.removeFromParent();
  }

  /** 0 low, 1 medium, 2 high */
  setQuality(q: number) {
    this.quality = q;
    this.resize();
    this.mVol.uniforms.uSteps.value = [8, 12, this.mobile ? 14 : 22][q];
    const n = [1024, 1536, this.mobile ? 1536 : 2048][q];
    if (n !== this.shadow.width) {
      this.makeShadow(n);
    }
  }
  setLines(l: number) {
    if (l !== this.lines) {
      this.lines = l;
      this.resize();
    }
  }

  /** Render one mesh to a small sprite, used for equipment icons. */
  sprite(mesh: THREE.Object3D, n: number, half: number): Uint8Array {
    const t = this.draw(mesh, n, half),
      px = new Uint8Array(n * n * 4);
    this.renderer.readRenderTargetPixels(t, 0, 0, n, n, px);
    t.dispose();
    return px;
  }
  /** The same without making the page wait for the graphics chip. Use this during play. */
  async spriteSoon(mesh: THREE.Object3D, n: number, half: number): Promise<Uint8Array> {
    const t = this.draw(mesh, n, half),
      px = new Uint8Array(n * n * 4);
    try {
      await this.renderer.readRenderTargetPixelsAsync(t, 0, 0, n, n, px);
    } finally {
      t.dispose();
    }
    return px;
  }
  private draw(mesh: THREE.Object3D, n: number, half: number) {
    const s = new THREE.Scene(),
      c = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 30),
      at = new THREE.Vector3(0, 500, 0);
    const t = new THREE.WebGLRenderTarget(n, n, {
      type: THREE.UnsignedByteType,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    });
    const g = new THREE.Group();
    g.add(mesh);
    g.position.copy(at);
    s.add(g);
    this.axes();
    c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(this.right, this.up, this.view));
    c.position.copy(at).addScaledVector(this.view, 10);
    c.layers.enableAll();
    const r = this.renderer;
    r.setRenderTarget(t);
    r.setClearColor(0, 0);
    r.clear();
    r.render(s, c);
    r.setRenderTarget(null);
    return t;
  }
}
