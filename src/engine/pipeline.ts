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
uniform sampler2D uCol,uNrm,uFx,uVol,uB1,uB2,uB3; uniform highp sampler2D uDepth; uniform vec2 uRes,uPix; uniform vec3 uSunCol,uGrade; uniform float uRange,uHurt,uTime,uLow; uniform vec4 uShock; ${NOISE}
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
    c*=1.-dark*.62*n.a; c*=1.+hi*.55*(1.-dark)*n.a;
  }
  vec4 fx=texture(uFx,uv); c=c*(1.-clamp(fx.a,0.,1.))+min(fx.rgb,vec3(1.9));
  float v=0.; for(int y=0;y<4;y++)for(int x=0;x<4;x++) v+=texture(uVol,uv+(vec2(x,y)-1.5)*e).r; v/=16.;
  float bd=bayer4(gl_FragCoord.xy+uPix)-.47;
  v=smoothstep(.42,1.05,v); v=floor(v*20.+.5+bd*.8)/20.;
  c=c*(1.-v*.16)+uSunCol*vec3(1.,.92,.70)*v*.115;
  c+=texture(uB1,uv).rgb*.22+texture(uB2,uv).rgb*.22+texture(uB3,uv).rgb*.24;
  c=aces(c*.92);
  float l=dot(c,vec3(.3,.59,.11));
  c=mix(c,c*vec3(.86,1.02,1.12),(1.-smoothstep(.0,.35,l))*.7); c=mix(c,c*vec3(1.07,1.01,.90),smoothstep(.4,.9,l));
  c=mix(vec3(l),c,1.16-uLow*.75);
  vec2 q=vUv-.5; float vg=smoothstep(.85,.28,length(q*vec2(.95,1.05))); c*=mix(.42,1.,vg);
  c=mix(c,vec3(.55,.03,.05),uHurt*smoothstep(.2,.75,length(q))*.8);
  c=pow(c,vec3(1./2.2)); c=floor(c*36.+.5+bd*.55)/36.;
  o=vec4(c*uGrade,1.); }`;

const UP_FS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uLow,uOff,uCan; uniform float uScale;
void main(){ vec2 px=gl_FragCoord.xy/uScale+1.+uOff; o=vec4(texture(uT,(floor(px)+.5)/uLow).rgb,1.); }`;

const quadGeo = new THREE.BufferGeometry();
quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

export class Pipeline {
  renderer: THREE.WebGLRenderer;
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 90);
  private rcam = new THREE.OrthographicCamera();
  private sun = new THREE.OrthographicCamera(-19, 19, 19, -19, 1, 70);
  private main!: THREE.WebGLRenderTarget; private refl!: THREE.WebGLRenderTarget; private fx!: THREE.WebGLRenderTarget;
  private vol!: THREE.WebGLRenderTarget; private out!: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget[] = [];
  private shadow: THREE.WebGLRenderTarget;
  private qs = new THREE.Scene(); private qc = new THREE.OrthographicCamera(); private qm: THREE.Mesh;
  private mVol; private mBlur; private mComp; private mUp;
  lowW = 0; lowH = 0; scale = 3; ppm = 36;
  right = new THREE.Vector3(); up = new THREE.Vector3(); view = new THREE.Vector3();
  target = new THREE.Vector3(); shake = new THREE.Vector2(); shock = new THREE.Vector4(); hurt = 0; low = 0;
  quality = 2; private frame = 0; canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, mobile: boolean) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.autoClear = false; this.renderer.toneMapping = THREE.NoToneMapping;
    const pitch = THREE.MathUtils.degToRad(36), yaw = Math.PI / 4;
    this.view.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    this.right.set(Math.cos(yaw), 0, -Math.sin(yaw)); this.up.crossVectors(this.view, this.right);
    G.uView.value.copy(this.view);
    const sm = mobile ? 1024 : 2048;
    this.shadow = new THREE.WebGLRenderTarget(sm, sm, { depthTexture: new THREE.DepthTexture(sm, sm, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    G.uShadowMap.value = this.shadow.depthTexture; G.uShadowPx.value = 1 / sm;
    this.sun.position.copy(G.uSunDir.value).multiplyScalar(35); this.sun.lookAt(0, 0, 0); this.sun.updateMatrixWorld(); this.sun.layers.set(LAYER.SHADOW);
    G.uShadowMat.value.multiplyMatrices(this.sun.projectionMatrix, this.sun.matrixWorldInverse);
    this.rcam.matrixAutoUpdate = false; this.rcam.matrixWorldAutoUpdate = false;
    const q = (fs: string, u: Record<string, THREE.IUniform>) =>
      new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD_VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.mVol = q(VOL_FS, { uDepth: G.uDepth, uShadowMap: G.uShadowMap, uInvVP: { value: new THREE.Matrix4() }, uShadowMat: G.uShadowMat, uView: G.uView, uTime: G.uTime, uSteps: { value: mobile ? 14 : 22 } });
    this.mBlur = q(BLUR_FS, { uT: { value: null }, uD: { value: new THREE.Vector2() }, uThr: { value: 0 } });
    this.mComp = q(COMP_FS, { uCol: { value: null }, uNrm: { value: null }, uFx: { value: null }, uVol: { value: null }, uB1: { value: null }, uB2: { value: null }, uB3: { value: null }, uDepth: G.uDepth, uRes: G.uRes, uPix: G.uPix, uSunCol: G.uSunCol, uGrade: { value: new THREE.Vector3(1, 1, 1) }, uRange: { value: 89.9 }, uHurt: { value: 0 }, uTime: G.uTime, uLow: { value: 0 }, uShock: { value: this.shock } });
    this.mUp = q(UP_FS, { uT: { value: null }, uLow: { value: new THREE.Vector2() }, uOff: { value: new THREE.Vector2() }, uCan: { value: new THREE.Vector2() }, uScale: { value: 1 } });
    this.qm = new THREE.Mesh(quadGeo, this.mUp); this.qm.frustumCulled = false; this.qs.add(this.qm);
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.max(2, Math.round(window.innerWidth * dpr)), h = Math.max(2, Math.round(window.innerHeight * dpr));
    const portrait = h > w;
    this.scale = Math.max(1, Math.round(Math.min(w, h) / (portrait ? 310 : 375)));
    this.ppm = portrait ? 34 : 40; G.uPPM.value = this.ppm;
    this.renderer.setPixelRatio(1); this.renderer.setSize(w, h, false);
    this.lowW = Math.ceil(w / this.scale) + 3; this.lowH = Math.ceil(h / this.scale) + 3;
    const L = this.lowW, H = this.lowH, N = THREE.NearestFilter, F = THREE.HalfFloatType;
    [this.main, this.refl, this.fx, this.vol, this.out, ...this.b].forEach((t) => t?.dispose());
    const rt = (a: number, b: number, o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { minFilter: N, magFilter: N, type: F, depthBuffer: false, ...o });
    const dt = new THREE.DepthTexture(L, H, THREE.UnsignedIntType);
    this.main = rt(L, H, { count: 2, depthBuffer: true, depthTexture: dt });
    this.main.textures[1].type = THREE.UnsignedByteType;
    this.refl = rt(L, H, { depthBuffer: true }); this.fx = rt(L, H); this.vol = rt(L, H, { type: F });
    this.out = rt(L, H, { type: THREE.UnsignedByteType });
    const lin = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const;
    this.b = [2, 2, 4, 4, 8, 8].map((d) => rt(L / d, H / d, lin));
    G.uDepth.value = dt; G.uRefl.value = this.refl.texture; G.uRes.value.set(L, H);
    const c = this.cam; c.right = L / 2 / this.ppm; c.left = -c.right; c.top = H / 2 / this.ppm; c.bottom = -c.top; c.updateProjectionMatrix();
  }

  /** Snap the camera to whole art-pixels; the remainder is applied when upscaling. */
  private place() {
    const T = this.target, p = this.ppm;
    const a = T.dot(this.right) + this.shake.x / p, b = T.dot(this.up) + this.shake.y / p;
    const sa = Math.round(a * p), sb = Math.round(b * p);
    const c = this.cam;
    c.position.copy(this.right).multiplyScalar(sa / p).addScaledVector(this.up, sb / p).addScaledVector(this.view, T.dot(this.view) + 42);
    c.up.set(0, 1, 0); c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(this.right, this.up, this.view)); c.updateMatrixWorld();
    this.mUp.uniforms.uOff.value.set(a * p - sa, b * p - sb);
    G.uPix.value.set((sa % 64) + 128, (sb % 64) + 128);
    const m = new THREE.Vector3().copy(G.uHero.value).project(c);
    G.uHeroPx.value.set((m.x * 0.5 + 0.5) * this.lowW, (m.y * 0.5 + 0.5) * this.lowH, m.z * 0.5 + 0.5);
  }

  toScreen(p: THREE.Vector3, out: { x: number; y: number }) {
    const o = this.mUp.uniforms.uOff.value as THREE.Vector2;
    const d = new THREE.Vector3().copy(p).sub(this.cam.position), s = this.scale / this.cssRatio();
    out.x = (d.dot(this.right) * this.ppm + this.lowW / 2 - 1 - o.x) * s;
    out.y = window.innerHeight - (d.dot(this.up) * this.ppm + this.lowH / 2 - 1 - o.y) * s;
    return out;
  }
  cssRatio() { return this.canvas.width / window.innerWidth; }
  toGround(x: number, y: number, out: THREE.Vector3) {
    const r = this.cssRatio() / this.scale;
    const a = (x * r - this.lowW / 2 + 1) / this.ppm, b = ((window.innerHeight - y) * r - this.lowH / 2 + 1) / this.ppm;
    out.copy(this.cam.position).addScaledVector(this.right, a).addScaledVector(this.up, b);
    return out.addScaledVector(this.view, -out.y / this.view.y);
  }

  private pass(m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget | null) { this.qm.material = m; this.renderer.setRenderTarget(t); this.renderer.render(this.qs, this.qc); }

  render(scene: THREE.Scene) {
    const r = this.renderer; this.place(); this.frame++;
    scene.updateMatrixWorld();
    // --- sun shadow map
    const swapped: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [];
    scene.traverseVisible((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.castShadow) { swapped.push([m, m.material]); m.material = m.userData.depth; } });
    G.uBR.value.set(1, 0, 0).applyQuaternion(this.sun.quaternion); G.uBU.value.set(0, 1, 0).applyQuaternion(this.sun.quaternion);
    r.setRenderTarget(this.shadow); r.setClearColor(0, 1); r.clear(); r.render(scene, this.sun);
    for (const [m, k] of swapped) m.material = k;
    G.uBR.value.copy(this.right); G.uBU.value.copy(this.up);
    // --- planar reflection
    if (this.quality > 0 || this.frame % 2) {
      const R = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * WATER_Y, 0, 0, 1, 0, 0, 0, 0, 1);
      const c = this.rcam; c.projectionMatrix.copy(this.cam.projectionMatrix); c.projectionMatrixInverse.copy(this.cam.projectionMatrixInverse);
      c.matrixWorld.multiplyMatrices(R, this.cam.matrixWorld); c.matrixWorldInverse.copy(c.matrixWorld).invert();
      G.uClipY.value = WATER_Y - 0.04; G.uFxDepth.value = 0;
      r.setRenderTarget(this.refl); r.setClearColor(0, 0); r.clear();
      c.layers.set(LAYER.REFLECT); r.render(scene, c); c.layers.set(LAYER.FX); r.render(scene, c);
      G.uClipY.value = -100; G.uFxDepth.value = 1;
    }
    // --- beauty + normals
    const fog = G.uFog.value; r.setRenderTarget(this.main); r.setClearColor(new THREE.Color().copy(fog), 1); r.clear();
    this.cam.layers.set(LAYER.MAIN); this.cam.layers.enable(LAYER.REFLECT); r.render(scene, this.cam);
    // --- effects
    r.setRenderTarget(this.fx); r.setClearColor(0, 0); r.clear(); this.cam.layers.set(LAYER.FX); r.render(scene, this.cam);
    // --- light shafts
    (this.mVol.uniforms.uInvVP.value as THREE.Matrix4).multiplyMatrices(this.cam.matrixWorld, this.cam.projectionMatrixInverse);
    this.pass(this.mVol, this.vol);
    // --- composite. Bloom reads scene and effects separately so neither pass needs a copy.
    const B = this.mBlur.uniforms, bl = (src: THREE.Texture, dst: THREE.WebGLRenderTarget, x: number, y: number, thr: number) => { B.uT.value = src; (B.uD.value as THREE.Vector2).set(x, y); B.uThr.value = thr; this.pass(this.mBlur, dst); };
    const b = this.b, L = this.lowW, H = this.lowH;
    bl(this.main.textures[0], b[1], 2 / L, 0, 1.15);
    this.mBlur.blending = THREE.AdditiveBlending; bl(this.fx.texture, b[1], 2 / L, 0, 0.35); this.mBlur.blending = THREE.NoBlending;
    bl(b[1].texture, b[0], 0, 2 / H, 0); bl(b[0].texture, b[3], 4 / L, 0, 0); bl(b[3].texture, b[2], 0, 4 / H, 0);
    bl(b[2].texture, b[5], 8 / L, 0, 0); bl(b[5].texture, b[4], 0, 8 / H, 0);
    const C = this.mComp.uniforms; C.uCol.value = this.main.textures[0]; C.uNrm.value = this.main.textures[1]; C.uFx.value = this.fx.texture; C.uVol.value = this.vol.texture;
    C.uB1.value = b[0].texture; C.uB2.value = b[2].texture; C.uB3.value = b[4].texture; C.uHurt.value = this.hurt; C.uLow.value = this.low;
    this.pass(this.mComp, this.out);
    const u = this.mUp.uniforms; u.uT.value = this.out.texture; u.uLow.value.set(L, H); u.uScale.value = this.scale; this.pass(this.mUp, null);
  }
  setQuality(q: number) { this.quality = q; this.mVol.uniforms.uSteps.value = q === 2 ? 20 : q === 1 ? 12 : 8; }
}
