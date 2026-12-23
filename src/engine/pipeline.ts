import * as THREE from 'three';
import { G, LAYER, MAX_CASTERS, MAX_FEET, NO_BOUNCE, NO_SHADE, NO_SOFT, WATER_Y } from './globals';
import { chipOf, type Chip } from './chip';
import { Floor } from './floor';
import { feetMat } from './materials';
import { NOISE } from './shaders';
import { clamp } from './util';

const QUAD_VS = `out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;

const VOL_FS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o;
uniform highp sampler2D uDepth; uniform highp sampler2DShadow uShadowMap; uniform mat4 uInvVP,uShadowMat; uniform vec3 uView; uniform float uTime,uSteps; ${NOISE}
void main(){
  float z=texture(uDepth,vUv).r; vec4 h=uInvVP*vec4(vUv*2.-1.,z*2.-1.,1.); vec3 P=h.xyz/h.w;
  float len=min((7.5-P.y)/uView.y,15.); float st=len/uSteps; vec2 g=mod(gl_FragCoord.xy,4.); float j=fract(floor(g.x)*.25+floor(g.y)*.3125+.03); float s=0.;
  for(float i=0.;i<uSteps;i++){ vec3 p=P+uView*(i+j)*st; vec3 c=(uShadowMat*vec4(p,1.)).xyz*.5+.5;
    float l=texture(uShadowMap,vec3(c.xy,c.z-.001));
    if(c.x<0.||c.y<0.||c.x>1.||c.y>1.) l=.25;
    float dust=.55+.9*noise(vec2(p.x*.5+p.z*.5-uTime*.12,p.y*.9-p.x*.3+uTime*.05));
    s+=l*dust*exp(-max(p.y,0.)*.10); }
  o=vec4(s/uSteps*min(1.,len/9.)); }`;

/** How much of a block of the shadow map is covered, then the depth in metres and its square times that. The ground is not in the map. */
const SOFT_FS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; uniform highp sampler2D uMap; uniform float uSide;
void main(){ vec2 s=vec2(textureSize(uMap,0)); vec2 a=(vUv-.5/uSide)*s; vec3 m=vec3(0); float st=s.x/uSide/4.;
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){ float z=(texelFetch(uMap,clamp(ivec2(a+(vec2(i,j)+.5)*st),ivec2(0),ivec2(s)-1),0).r-.5)*89.; if(z<44.4) m+=vec3(1.,z,z*z); }
  o=vec4(m/16.,1.); }`;

/** A small copy of the picture, light only, that the bounce is gathered from. */
const LIT_FS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uCol,uFx,uNrm; uniform vec2 uD;
void main(){ vec3 c=vec3(0); float w=0.;
  for(int y=0;y<2;y++)for(int x=0;x<2;x++){ vec2 u=vUv+(vec2(x,y)-.5)*uD; vec4 f=texture(uFx,u); vec3 t=texture(uCol,u).rgb*(1.-clamp(f.a,0.,1.))+f.rgb*1.4; float m=max(t.r,max(t.g,t.b)); t*=min(1.,3.5/max(m,.001)); float k=1./(1.+m*.35); c+=t*k; w+=k; }
  o=vec4(c/w,1.); }`;

/**
 * Light from surface to surface, in screen space. The camera has no perspective, so a step on the screen is the same number
 * of metres everywhere. Around each spot a spiral of samples asks how much of the sky other things hide, and how much light
 * they send back. Then it walks towards the nearest lamps to see if something stands in between.
 */
const GI_FS = /* glsl */ `precision highp float; in vec2 vUv; layout(location=0) out vec4 oG; layout(location=1) out vec4 oS;
uniform highp sampler2D uDepth; uniform sampler2D uNrm,uLit; uniform mat4 uInvVP; uniform vec3 uView,uBR,uBU; uniform vec2 uSpan; uniform float uTaps,uLamps,uWalk,uLod; uniform vec4 uSP[${MAX_CASTERS}],uFeet[${MAX_FEET}]; uniform vec4 uLS;
float D(vec2 u){ return textureLod(uDepth,u,0.).r; }
void main(){
  float z=D(vUv); if(z>.9999){ oG=vec4(0,0,0,1); oS=vec4(1); return; }
  vec4 h=uInvVP*vec4(vUv*2.-1.,z*2.-1.,1.); vec3 P=h.xyz/h.w,N=normalize(textureLod(uNrm,vUv,0.).rgb*2.-1.+vec3(0.,.001,0.));
  vec2 g=mod(floor(gl_FragCoord.xy),4.); float j=fract(g.x*.25+g.y*.3125+.03),turn=(g.x+g.y*4.)*.3927*1.618;
  P+=N*.02; float occ=0.; vec3 lit=vec3(0); const float R=2.8;
  for(float i=0.;i<uTaps;i++){
    float t=(i+j)/uTaps,r=.05+R*t*t,a=turn+i*2.39996; vec2 d=vec2(cos(a),sin(a))*r,u=vUv+d/uSpan; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) continue;
    vec3 V=uBR*d.x+uBU*d.y+uView*(z-D(u))*89.9; float l=dot(V,V)+1e-4,c=max(0.,dot(N,V)/sqrt(l)-.08);
    occ+=c*max(0.,1.-l/(1.7*1.7))*(1.5-t*.5);
    lit+=textureLod(uLit,u,log2(1.+r*uLod)).rgb*c*min(1.,4.*r*sqrt(t)*R/(uTaps*(l+.04)));
  }
  // Legs are too thin for the samples above to notice, so whoever stands here gets a round shade of their own
  float feet=1.; if(N.y>.3) for(int i=0;i<${MAX_FEET};i++){ vec4 f=uFeet[i]; if(f.w<=0.) break; vec3 q=P-f.xyz; float e=dot(q.xz,q.xz)/(f.w*f.w); if(e<1.&&abs(q.y)<.35){ e=1.-e; feet*=1.-.92*smoothstep(0.,.85,e); } }
  float open=clamp(1.-occ*4.4/uTaps,0.,1.); oG=vec4(min(lit*1.15,vec3(3.)),(open*open*(3.-2.*open)*.9+.1)*feet);
  vec4 s=vec4(1);
  for(int k=0;k<4;k++){ if(float(k)>=uLamps) break; vec3 L=uSP[k].xyz-P; float len=length(L); if(uLS[k]<=0.||len>uSP[k].w) continue;
    float far=min(len-.42,3.6),hid=0.; if(far<.1) continue; L/=len; vec2 du=vec2(dot(L,uBR),dot(L,uBU))/uSpan; float dz=dot(L,uView);
    for(float i=0.;i<uWalk;i++){ float t=(i+j)/uWalk; t=(.06+.94*t*t)*far; vec2 u=vUv+du*t; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) break; float q=(z-D(u))*89.9-dz*t; hid=max(hid,smoothstep(.02,.09,q)*smoothstep(1.3,.7,q)*(1.-.45*t/3.6)); }
    s[k]=1.-hid; }
  oS=s; }`;

/** Evens out the four by four pattern of the pass above, but never across an edge. */
const GIB_FS = /* glsl */ `precision highp float; in vec2 vUv; layout(location=0) out vec4 oG; layout(location=1) out vec4 oS;
uniform highp sampler2D uDepth; uniform sampler2D uNrm,uA,uB; uniform vec3 uView,uBR,uBU; uniform vec2 uD,uSpan;
void main(){
  float z=textureLod(uDepth,vUv,0.).r; vec3 N=normalize(textureLod(uNrm,vUv,0.).rgb*2.-1.+vec3(0.,.001,0.)); vec4 a=vec4(0),b=vec4(0); float w=0.;
  for(int i=-2;i<=2;i++){ vec2 e=uD*float(i),u=vUv+e; vec3 V=uBR*e.x*uSpan.x+uBU*e.y*uSpan.y+uView*(textureLod(uDepth,u,0.).r-z)*-89.9; float k=(abs(i)==2?.5:1.)*(i==0?1.:exp(-abs(dot(N,V))*14.)+.002); a+=textureLod(uA,u,0.)*k; b+=textureLod(uB,u,0.)*k; w+=k; }
  oG=a/w; oS=b/w; }`;

const BLUR_FS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uD;
void main(){ vec3 c=vec3(0); float w[5]=float[](.227,.194,.121,.054,.016); for(int i=-4;i<=4;i++) c+=texture(uT,vUv+uD*float(i)).rgb*w[abs(i)]; o=vec4(c,1.); }`;

/** First step of the bloom: shrink, keep only what is bright, and tame lone sparks so they do not flicker. */
const PICK_FS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uD; uniform float uThr;
void main(){ vec3 c=vec3(0); float s=0.;
  for(int y=0;y<2;y++)for(int x=0;x<2;x++){ vec3 t=texture(uT,vUv+(vec2(x,y)-.5)*uD).rgb; float m=max(t.r,max(t.g,t.b)); t=min(t*max(0.,m-uThr)/max(m,.001),vec3(6.)); float w=1./(1.+m*.5); c+=t*w; s+=w; }
  o=vec4(c/s,1.); }`;

const COMP_FS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uCol,uNrm,uFx,uVol,uB1,uB2,uB3; uniform highp sampler2D uDepth; uniform vec2 uRes; uniform vec3 uShaft,uLoTint,uHiTint; uniform float uRange,uHurt,uTime,uLow,uFade,uExp,uSat,uVig,uCon,uFlashW,uPPM; uniform vec4 uShock; ${NOISE}
float D(vec2 u){ return texture(uDepth,u).r*uRange; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec2 e=max(1.,uPPM/80.)/uRes,uv=vUv;
  if(uShock.w>0.){ vec2 d=(vUv-uShock.xy)*uRes/uRes.y; d.y*=1.7; float l=length(d); float w=(l-uShock.z)*11.; uv-=d/(l+.001)*exp(-w*w)*uShock.w*.03/vec2(uRes.x/uRes.y,1.7); }
  vec3 c=texture(uCol,uv).rgb; vec4 n=texture(uNrm,uv); float z=D(uv);
  if(n.a>.1){
    // A thin dark line where one thing passes behind another, and a light one along edges that face up
    float dark=0.,hi=0.; vec3 N=n.rgb*2.-1.;
    for(int i=0;i<4;i++){ vec2 q=uv+vec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0)*e; float dz=D(q)-z; dark=max(dark,smoothstep(.16,.36,dz));
      vec4 m=texture(uNrm,q); vec3 M=m.rgb*2.-1.; float df=dot(N-M,vec3(.45,.8,.4)); if(abs(dz)<.14&&m.a>.1) hi=max(hi,smoothstep(.16,.42,df)*smoothstep(.94,.76,dot(N,M))); }
    c*=1.-dark*.5*n.a; c*=1.+hi*.34*(1.-dark)*n.a;
  }
  vec4 fx=texture(uFx,uv); c=c*(1.-clamp(fx.a,0.,1.))+min(fx.rgb,vec3(1.9));
  float v=smoothstep(.42,1.05,texture(uVol,uv).r);
  c=c*(1.-v*.16)+uShaft*v;
  c+=texture(uB1,uv).rgb*.22+texture(uB2,uv).rgb*.22+texture(uB3,uv).rgb*.24;
  c=aces(c*.92*uExp); vec3 g=sqrt(c); c=mix(c,pow(g*g*(3.-2.*g),vec3(2.)),uCon);
  float l=dot(c,vec3(.3,.59,.11));
  c=mix(c,c*uLoTint,(1.-smoothstep(.0,.35,l))*.7); c=mix(c,c*uHiTint,smoothstep(.4,.9,l));
  c=mix(vec3(l),c,uSat-uLow*.75);
  vec2 q=vUv-.5; float vg=smoothstep(.85,.28,length(q*vec2(.95,1.05))); c*=mix(uVig,1.,vg);
  c=mix(c,vec3(.55,.03,.05),uHurt*smoothstep(.2,.75,length(q))*.8);
  c=mix(c,vec3(1.,.97,.9),uFlashW);
  // A breath of noise, too weak to see, keeps dark gradients from showing steps
  c=pow(max(c,0.),vec3(1./2.2)); c*=1.-uFade; c+=(hash(gl_FragCoord.xy)-.5)/255.;
  o=vec4(c,1.); }`;

/** The same colours as above for the lowest quality: no lines along edges, no light shafts, and one round of glow instead of three. */
const LITE_FS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uCol,uFx,uB1; uniform vec2 uRes; uniform vec3 uLoTint,uHiTint; uniform float uHurt,uLow,uFade,uExp,uSat,uVig,uCon,uFlashW; uniform vec4 uShock;
void main(){
  vec2 uv=vUv;
  if(uShock.w>0.){ vec2 d=(vUv-uShock.xy)*uRes/uRes.y; d.y*=1.7; float l=length(d); float w=(l-uShock.z)*11.; uv-=d/(l+.001)*exp(-w*w)*uShock.w*.03/vec2(uRes.x/uRes.y,1.7); }
  vec3 c=texture(uCol,uv).rgb; vec4 fx=texture(uFx,uv); c=c*(1.-clamp(fx.a,0.,1.))+min(fx.rgb,vec3(1.9))+texture(uB1,uv).rgb*.6;
  c*=.92*uExp; c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); vec3 g=sqrt(c); c=mix(c,(g*g*(3.-2.*g))*(g*g*(3.-2.*g)),uCon);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(c,c*uLoTint,(1.-smoothstep(.0,.35,l))*.7); c=mix(c,c*uHiTint,smoothstep(.4,.9,l)); c=mix(vec3(l),c,uSat-uLow*.75);
  vec2 q=vUv-.5; float r=length(q); c*=mix(uVig,1.,smoothstep(.85,.28,r)); c=mix(c,vec3(.55,.03,.05),uHurt*smoothstep(.2,.75,r)*.8); c=mix(c,vec3(1.,.97,.9),uFlashW);
  o=vec4(pow(max(c,0.),vec3(1./2.2))*(1.-uFade),1.); }`;

/**
 * The last pass smooths staircases along edges (after Timothy Lottes' FXAA 3) and, when the scene was drawn
 * smaller than the screen, enlarges it. Flat areas are left alone, so detail inside surfaces stays sharp.
 */
const UP_FS = /* glsl */ `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uT; uniform vec2 uLow,uOff; uniform float uScale,uSharp;
float L(vec2 u){ return dot(textureLod(uT,u,0.).rgb,vec3(.299,.587,.114)); }
void main(){
  vec2 e=1./uLow,u=(gl_FragCoord.xy/uScale+1.+uOff)*e; vec3 c=textureLod(uT,u,0.).rgb;
  float m=dot(c,vec3(.299,.587,.114)),n=L(u+vec2(0,e.y)),s=L(u-vec2(0,e.y)),w=L(u-vec2(e.x,0)),r=L(u+vec2(e.x,0));
  float hi=max(m,max(max(n,s),max(w,r))),lo=min(m,min(min(n,s),min(w,r))),range=hi-lo;
  if(range<max(.045,hi*.11)){ o=vec4(c+(c*4.-textureLod(uT,u+vec2(0,e.y),0.).rgb-textureLod(uT,u-vec2(0,e.y),0.).rgb-textureLod(uT,u+vec2(e.x,0),0.).rgb-textureLod(uT,u-vec2(e.x,0),0.).rgb)*uSharp,1.); return; }
  float nw=L(u+vec2(-e.x,e.y)),ne=L(u+e),sw=L(u-e),se=L(u+vec2(e.x,-e.y));
  float eh=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*r),ev=abs(nw+ne-2.*n)+2.*abs(w+r-2.*m)+abs(sw+se-2.*s); bool h=eh>=ev;
  float a=h?s:w,b=h?n:r,ga=abs(a-m),gb=abs(b-m); float st=h?e.y:e.x; float g=max(ga,gb)*.25,avg; if(ga>=gb){ st=-st; avg=(a+m)*.5; } else avg=(b+m)*.5;
  vec2 p=u,d=h?vec2(e.x,0):vec2(0,e.y); if(h) p.y+=st*.5; else p.x+=st*.5;
  vec2 p1=p-d,p2=p+d; float l1=L(p1)-avg,l2=L(p2)-avg; bool k1=abs(l1)>=g,k2=abs(l2)>=g; float q=1.5;
  for(int i=0;i<6&&!(k1&&k2);i++){ if(!k1){ p1-=d*q; l1=L(p1)-avg; k1=abs(l1)>=g; } if(!k2){ p2+=d*q; l2=L(p2)-avg; k2=abs(l2)>=g; } q=i<3?1.5+.5*float(i):4.; }
  float d1=h?u.x-p1.x:u.y-p1.y,d2=h?p2.x-u.x:p2.y-u.y; bool nearer=d1<d2; float off=.5-min(d1,d2)/(d1+d2);
  if((m-avg<0.)==((nearer?l1:l2)<0.)) off=0.;
  float sub=clamp(abs((2.*(n+s+w+r)+nw+ne+sw+se)/12.-m)/range,0.,1.); sub=smoothstep(0.,1.,sub); off=max(off,sub*sub*.5);
  if(h) u.y+=off*st; else u.x+=off*st; o=vec4(textureLod(uT,u,0.).rgb,1.); }`;

const quadGeo = new THREE.BufferGeometry();
quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

export interface Grade {
  shaft: [number, number, number];
  lo: [number, number, number];
  hi: [number, number, number];
  exp: number;
  sat: number;
  vig: number;
  /** Extra contrast, 0 to 1. */
  con?: number;
}
export const PITCH = THREE.MathUtils.degToRad(36),
  YAW = Math.PI / 4;
/** Share of the screen's own pixels that is drawn, along each side. The last step is one to one. */
export const RES = [0.5, 0.62, 0.75, 1];
/** Lines on the short side that glow, light shafts and reflections were tuned for. They are soft, so they stay near it. */
const SOFT = 560;
/** Most lines on the short side that the lowest sharpness draws, however fine the screen is. */
const LOW_MAX = 500;
/** At the lowest quality the shadows of the scenery are drawn again when the picture has moved this many metres. */
const STILL = 3;
/** Side of the blurred copy of the shadow map. */
const SOFT_SIDE = 640;
/** Above this many pixels, four samples in each would cost more memory than smoother leaves are worth. */
const MSAA_MAX = 3.8e6;

const STUDIO: ['uSunCol' | 'uAmbHi' | 'uAmbLo' | 'uEnvLo' | 'uEnvHi', [number, number, number]][] = [
  ['uSunCol', [0.68, 0.63, 0.55]],
  ['uAmbHi', [0.2, 0.23, 0.29]],
  ['uAmbLo', [0.11, 0.1, 0.13]],
  ['uEnvLo', [0.1, 0.09, 0.1]],
  ['uEnvHi', [0.42, 0.5, 0.62]],
];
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
  private volB!: THREE.WebGLRenderTarget;
  private pick!: THREE.WebGLRenderTarget;
  /** What the bounce is gathered from, and the bounce itself with the shade from lamps beside it. */
  private lit!: THREE.WebGLRenderTarget;
  private gi: THREE.WebGLRenderTarget[] = [];
  private soft: THREE.WebGLRenderTarget[] = [];
  private b: THREE.WebGLRenderTarget[] = [];
  /** How much larger the picture is than SOFT. */
  private k = 1;
  private shadow!: THREE.WebGLRenderTarget;
  private qs = new THREE.Scene();
  private qc = new THREE.OrthographicCamera();
  private qm: THREE.Mesh;
  private mVol;
  private mBlur;
  private mPick;
  private mSoft;
  private mLit;
  private mGi;
  private mGib;
  private mComp;
  private mLite;
  private mUp;
  lowW = 0;
  lowH = 0;
  /** Screen pixels per drawn pixel. */
  scale = 1;
  ppm = 48;
  private basePpm = 48;
  /** Pixels drawn beyond each edge, for the part of a pixel the camera has moved. */
  private pad = 1;
  right = new THREE.Vector3();
  up = new THREE.Vector3();
  view = new THREE.Vector3();
  target = new THREE.Vector3();
  shake = new THREE.Vector2();
  shock = new THREE.Vector4();
  hurt = 0;
  low = 0;
  /** Colour held back for a moment, 0..1, on top of `low`. */
  hush = 0;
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
  res = 3;
  private frame = 0;
  private size = '';
  private kept = new WeakSet<object>();
  private held = new Set<string>();
  private casters: { m: THREE.Mesh; k: THREE.Material | THREE.Material[] }[] = [];
  canvas: HTMLCanvasElement;
  chip: Chip;
  /** At the lowest quality everything takes shorter ways: see "Laveste innstilling" in the README. */
  get lite() {
    return this.quality < 1;
  }
  private plan: {
    ground: THREE.Object3D;
    full: THREE.Material;
    glow: THREE.Color;
    still: THREE.Object3D | null;
  } | null = null;
  private floor: Floor | null = null;
  private stillAt = new THREE.Vector3(1e9, 0, 0);
  private stillT = 0;
  private feet = new THREE.Scene();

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
    this.chip = chipOf(this.renderer.getContext());
    this.renderer.autoClear = false;
    // Asking for the compile log makes the page wait for the driver, one shader at a time.
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.axes();
    this.makeShadow(mobile ? 1280 : 3072);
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
      uSteps: { value: mobile ? 10 : 16 },
      uNoise: G.uNoise,
    });
    this.mBlur = q(BLUR_FS, {
      uT: { value: null },
      uD: { value: new THREE.Vector2() },
    });
    this.mPick = q(PICK_FS, {
      uT: { value: null },
      uD: { value: new THREE.Vector2() },
      uThr: { value: 0 },
    });
    this.mSoft = q(SOFT_FS, {
      uMap: G.uShadowMap,
      uSide: { value: SOFT_SIDE },
    });
    this.mLit = q(LIT_FS, {
      uCol: { value: null },
      uFx: { value: null },
      uD: { value: new THREE.Vector2() },
    });
    const span = { value: new THREE.Vector2() },
      nrm = { value: null };
    this.mGi = q(GI_FS, {
      uDepth: G.uDepth,
      uNrm: nrm,
      uLit: { value: null },
      uInvVP: this.mVol.uniforms.uInvVP,
      uView: G.uView,
      uBR: G.uBR,
      uBU: G.uBU,
      uSpan: span,
      uTaps: { value: 12 },
      uLamps: G.uLamps,
      uWalk: { value: 10 },
      uLod: { value: 1 },
      uSP: G.uSP,
      uFeet: G.uFeet,
      uLS: G.uLS,
    });
    this.mGib = q(GIB_FS, {
      uDepth: G.uDepth,
      uNrm: nrm,
      uA: { value: null },
      uB: { value: null },
      uView: G.uView,
      uBR: G.uBR,
      uBU: G.uBU,
      uD: { value: new THREE.Vector2() },
      uSpan: span,
    });
    for (let i = 0; i < 2; i++)
      this.soft.push(
        new THREE.WebGLRenderTarget(SOFT_SIDE, SOFT_SIDE, {
          type: THREE.HalfFloatType,
          depthBuffer: false,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
        }),
      );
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
      uPPM: G.uPPM,
      uNoise: G.uNoise,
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
      uCon: { value: 0 },
      uFlashW: { value: 0 },
      uShock: { value: this.shock },
    });
    this.mLite = q(LITE_FS, { ...this.mComp.uniforms });
    const f = new THREE.InstancedBufferGeometry();
    f.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, -1, 1, 0, 1, -1, 0, 1, 1, 0], 3));
    f.setIndex([0, 1, 2, 2, 1, 3]);
    f.instanceCount = MAX_FEET;
    const spots = new THREE.Mesh(f, feetMat());
    spots.frustumCulled = false;
    this.feet.add(spots);
    this.mUp = q(UP_FS, {
      uT: { value: null },
      uLow: { value: new THREE.Vector2() },
      uOff: { value: new THREE.Vector2() },
      uScale: { value: 1 },
      uSharp: { value: 0 },
    });
    this.qm = new THREE.Mesh(quadGeo, this.mUp);
    this.qm.frustumCulled = false;
    this.qs.add(this.qm);
    this.resize();
  }

  private makeShadow(n: number) {
    this.shadow?.dispose();
    this.shadow?.depthTexture?.dispose();
    // Two bytes of depth are steps of 1.4 mm here, and the colour is never read: a third of the memory it used to take
    const d = new THREE.DepthTexture(n, n, THREE.UnsignedShortType);
    // The graphics chip compares and blends four texels in each lookup, which makes soft edges for free
    d.compareFunction = THREE.LessEqualCompare;
    d.minFilter = d.magFilter = THREE.LinearFilter;
    this.shadow = new THREE.WebGLRenderTarget(n, n, {
      depthTexture: d,
      format: THREE.RedFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    });
    G.uShadowMap.value = d;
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
    u.uCon.value = g.con ?? 0;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.max(2, Math.round(window.innerWidth * dpr)),
      h = Math.max(2, Math.round(window.innerHeight * dpr));
    // iOS fires resize for every wobble of its toolbars. New buffers are only needed for a new size.
    const size = `${w}x${h}x${this.res}x${this.quality}`;
    if (size === this.size) return;
    this.size = size;
    const portrait = h > w * 1.1,
      short = Math.min(w, h);
    const res = this.res ? RES[this.res] : Math.min(RES[0], LOW_MAX / short),
      lite = this.lite;
    // At the lowest quality the picture goes straight to a small canvas that the browser enlarges, which saves a pass over every pixel
    this.scale = lite ? 1 : 1 / res;
    this.pad = lite ? 0 : 1;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(lite ? Math.round(w * res) : w, lite ? Math.round(h * res) : h, false);
    this.lowW = lite ? this.canvas.width : Math.ceil(w * res) + 3;
    this.lowH = lite ? this.canvas.height : Math.ceil(h * res) + 3;
    this.basePpm = Math.max(14, Math.round((short * res) / (portrait ? 9.4 : 10.6)));
    const L = this.lowW,
      H = this.lowH,
      N = THREE.NearestFilter,
      F = THREE.HalfFloatType,
      k = (this.k = Math.max(1, (short * res) / SOFT) * (lite ? 2 : 1));
    [this.main, this.refl, this.fx, this.vol, this.volB, this.pick, this.out, this.lit, ...this.gi, ...this.b].forEach((t) => t?.dispose());
    const lin = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    } as const;
    const rt = (a: number, b: number, o: THREE.RenderTargetOptions = {}) =>
      new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), {
        ...lin,
        type: F,
        depthBuffer: false,
        ...o,
      });
    const dt = new THREE.DepthTexture(L, H, THREE.UnsignedIntType),
      fine = !this.mobile && this.quality > 1 && L * H < MSAA_MAX;
    this.main = rt(L, H, {
      count: 2,
      depthBuffer: true,
      depthTexture: dt,
      samples: fine ? 4 : 0,
    });
    this.main.textures[1].type = THREE.UnsignedByteType;
    this.main.textures[1].minFilter = this.main.textures[1].magFilter = N;
    // What the lowest quality leaves out takes no memory either
    const rs = this.quality > 1 ? k : lite ? 1e9 : 2 * k,
      gone = lite ? 1e9 : 1;
    this.refl = rt(L / rs, H / rs, { depthBuffer: true });
    this.fx = rt(L, H);
    this.out = rt(L / gone, H / gone, { type: THREE.UnsignedByteType });
    const half = () => rt(L / k / 2 / gone, H / k / 2 / gone, { format: THREE.RedFormat });
    this.vol = half();
    this.volB = half();
    this.pick = rt(L / k / 2, H / k / 2);
    this.lit = rt(L / k / 4 / gone, H / k / 4 / gone, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.gi = [0, 1].map(() => {
      const t = rt(L / k / 2 / gone, H / k / 2 / gone, { count: 2 });
      t.textures[1].type = THREE.UnsignedByteType;
      return t;
    });
    G.uGIOn.value = 0;
    this.b = [2, 2, 4, 4, 8, 8].map((d) => rt(L / k / d, H / k / d));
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

  /** Snap the camera to whole pixels, so nothing shimmers as it moves. When enlarging, the remainder is applied then. */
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
    // Drawn pixels are large on the screen at the lowest quality, so whole steps would show as jerks
    const sa = this.lite ? a * p : Math.round(a * p),
      sb = this.lite ? b * p : Math.round(b * p);
    c.position
      .copy(this.right)
      .multiplyScalar(sa / p)
      .addScaledVector(this.up, sb / p)
      .addScaledVector(this.view, T.dot(this.view) + 42);
    c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(this.right, this.up, this.view));
    c.updateMatrixWorld();
    if (this.scale > 1) this.mUp.uniforms.uOff.value.set(a * p - sa, b * p - sb);
    else this.mUp.uniforms.uOff.value.set(0, 0);
    G.uPix.value.set((sa % 64) + 128, (sb % 64) + 128);
    const m = new THREE.Vector3().copy(G.uHero.value).project(c);
    G.uHeroPx.value.set((m.x * 0.5 + 0.5) * this.lowW, (m.y * 0.5 + 0.5) * this.lowH, m.z * 0.5 + 0.5);
  }

  /** The shadow map travels with the camera in whole texels, so shadow edges never crawl. */
  private placeSun() {
    const s = this.sun,
      dir = G.uSunDir.value;
    // No wider than the picture needs: finer shadows, and fewer things to draw into them. A low camera sees further.
    const far = Math.abs(this.pitch - PITCH) > 0.05 || this.zoom < 0.84,
      R = far
        ? 20
        : clamp(Math.ceil(Math.hypot(this.lowW / 2, this.lowH / 2 / Math.sin(PITCH)) / this.basePpm / 0.84 + 0.5), 12, 20) +
          (this.fixed ? STILL : 0);
    if (s.right !== R) {
      s.right = s.top = R;
      s.left = s.bottom = -R;
      s.updateProjectionMatrix();
    }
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
    out.x = (d.dot(this.right) * this.ppm + this.lowW / 2 - this.pad - o.x) * s;
    out.y = window.innerHeight - (d.dot(this.up) * this.ppm + this.lowH / 2 - this.pad - o.y) * s;
    return out;
  }
  cssRatio() {
    return this.canvas.width / window.innerWidth;
  }
  toGround(x: number, y: number, out: THREE.Vector3) {
    const r = this.cssRatio() / this.scale;
    const a = (x * r - this.lowW / 2 + this.pad) / this.ppm,
      b = ((window.innerHeight - y) * r - this.lowH / 2 + this.pad) / this.ppm;
    out.copy(this.cam.position).addScaledVector(this.right, a).addScaledVector(this.up, b);
    return out.addScaledVector(this.view, -out.y / this.view.y);
  }

  /** Scenery whose shadows can wait, if the quality is low and the place has any. */
  private get fixed() {
    return this.lite ? (this.plan?.still ?? null) : null;
  }
  /** The map tells which ground it has, and which of its things stand still. */
  setMap(m: Pipeline['plan']) {
    if (this.plan) this.plan.ground.traverse((o) => (o as THREE.Mesh).isMesh && ((o as THREE.Mesh).material = this.plan!.full));
    this.floor?.dispose();
    this.floor = null;
    this.plan = m;
    this.stir();
  }
  /** Something in the scenery moved: draw its shadows again, now and once it has come to rest. */
  stir() {
    this.stillAt.x = 1e9;
    this.stillT = performance.now() + 1500;
  }
  /** The light ground, painted ahead of the hero. */
  private lay() {
    const m = this.plan;
    if (!m || this.lite === !!this.floor) {
      if (!this.floor) return;
    } else {
      if (this.lite) this.floor = new Floor(m.glow);
      else {
        this.floor!.dispose();
        this.floor = null;
      }
      const mat = this.floor?.mat ?? m.full;
      m.ground.traverse((o) => (o as THREE.Mesh).isMesh && ((o as THREE.Mesh).material = mat));
      if (!this.floor) return;
    }
    const w = this.lowW / this.ppm / 2,
      h = this.lowH / this.ppm / 2 / Math.sin(this.pitch);
    this.floor.follow(this.target.x, this.target.z, (w + h) * Math.SQRT1_2 + 0.5, (q, t) => this.pass(q, t));
  }

  /** Blurred depth from the sun. The shadow map is read as plain numbers for this, which needs its comparison switched off. */
  private soften() {
    const r = this.renderer,
      gl = r.getContext() as WebGL2RenderingContext,
      tex = (
        r.properties.get(this.shadow.depthTexture!) as {
          __webglTexture?: WebGLTexture;
        }
      ).__webglTexture;
    if (!tex || this.quality < 1) {
      G.uSoft.value = NO_SOFT;
      return;
    }
    const set = (plain: boolean) => {
      r.state.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, plain ? gl.NONE : gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, plain ? gl.NEAREST : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, plain ? gl.NEAREST : gl.LINEAR);
    };
    const [a, b] = this.soft;
    set(true);
    this.pass(this.mSoft, a);
    set(false);
    this.blur(a, b, 1 / SOFT_SIDE, 0);
    this.blur(b, a, 0, 1 / SOFT_SIDE);
    G.uSoft.value = a.texture;
  }
  /** Bounce, contact shade and lamp shadows, for the next picture to use. */
  private bounce() {
    if (this.quality < 1) {
      G.uGI.value = NO_BOUNCE;
      G.uLV.value = NO_SHADE;
      G.uGIOn.value = 0;
      return;
    }
    // The bounce is soft and remembers where the camera was, so on phones each one serves two pictures
    if (this.mobile && G.uGIOn.value && this.frame % 2) return;
    const [a, b] = this.gi,
      L = this.mLit.uniforms,
      U = this.mGi.uniforms,
      V = this.mGib.uniforms;
    L.uCol.value = this.main.textures[0];
    L.uFx.value = this.fx.texture;
    (L.uD.value as THREE.Vector2).set(0.5 / this.lit.width, 0.5 / this.lit.height);
    this.pass(this.mLit, this.lit);
    U.uNrm.value = this.main.textures[1];
    U.uLit.value = this.lit.texture;
    (U.uSpan.value as THREE.Vector2).set(this.lowW / this.ppm, this.lowH / this.ppm);
    U.uLod.value = (this.ppm / this.k / 4) * 0.7;
    this.pass(this.mGi, a);
    const go = (s: THREE.WebGLRenderTarget, t: THREE.WebGLRenderTarget, x: number, y: number) => {
      V.uA.value = s.textures[0];
      V.uB.value = s.textures[1];
      (V.uD.value as THREE.Vector2).set(x, y);
      this.pass(this.mGib, t);
    };
    go(a, b, 1 / a.width, 0);
    go(b, a, 0, 1 / a.height);
    G.uGI.value = a.textures[0];
    G.uLV.value = a.textures[1];
    G.uGIMat.value.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse);
    G.uGIOn.value = 1;
  }
  private blur(src: THREE.WebGLRenderTarget, dst: THREE.WebGLRenderTarget, x: number, y: number) {
    const B = this.mBlur.uniforms;
    B.uT.value = src.texture;
    (B.uD.value as THREE.Vector2).set(x, y);
    this.pass(this.mBlur, dst);
  }
  private pass(m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget | null) {
    this.qm.material = m;
    this.renderer.setRenderTarget(t);
    this.renderer.render(this.qs, this.qc);
  }

  render(scene: THREE.Scene) {
    this.place();
    G.uLite.value = this.lite ? 1 : 0;
    this.lay();
    this.frame++;
    scene.updateMatrixWorld();
    // --- sun shadow map
    const still = this.fixed,
      late = !!this.stillT && performance.now() > this.stillT;
    if (!still || late || this.stillAt.distanceTo(this.target) > STILL) {
      this.shade(still ?? scene);
      this.stillAt.copy(this.target);
      if (late) this.stillT = 0;
    }
    G.uBR.value.copy(this.right);
    G.uBU.value.copy(this.up);
    this.soften();
    this.mirror(scene);
    this.beauty(scene);
    if (this.lite) this.finishLite();
    else this.finish();
    this.keep();
  }

  private shade(scene: THREE.Object3D) {
    const r = this.renderer,
      cast = this.casters;
    this.placeSun();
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
    r.render(scene as THREE.Scene, this.sun);
    for (const { m, k } of cast) m.material = k;
    cast.length = 0;
  }
  /** Planar reflection. */
  private mirror(scene: THREE.Scene) {
    const r = this.renderer,
      on = this.reflect && !this.lite;
    if (on) {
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
    } else if (this.mirrored) {
      // wet ground reads this texture too, so do not leave the last picture in it
      r.setRenderTarget(this.refl);
      r.setClearColor(0, 0);
      r.clear();
      this.mirrored = false;
    }
  }
  /** Colours and normals, then the effects. */
  private beauty(scene: THREE.Scene) {
    const r = this.renderer;
    r.setRenderTarget(this.main);
    r.setClearColor(new THREE.Color().copy(G.uFog.value), 1);
    r.clear();
    this.cam.layers.set(LAYER.MAIN);
    this.cam.layers.enable(LAYER.REFLECT);
    r.render(scene, this.cam);
    if (this.fixed) r.render(this.feet, this.cam);
    // --- effects
    r.setRenderTarget(this.fx);
    r.setClearColor(0, 0);
    r.clear();
    this.cam.layers.set(LAYER.FX);
    r.render(scene, this.cam);
  }
  private glow(thr: number, src: THREE.Texture, add: boolean) {
    const P = this.mPick.uniforms;
    P.uT.value = src;
    (P.uD.value as THREE.Vector2).set(this.k / this.lowW, this.k / this.lowH);
    P.uThr.value = thr;
    this.mPick.blending = add ? THREE.AdditiveBlending : THREE.NoBlending;
    this.pass(this.mPick, this.pick);
  }
  private finish() {
    // --- light shafts
    (this.mVol.uniforms.uInvVP.value as THREE.Matrix4).multiplyMatrices(this.cam.matrixWorld, this.cam.projectionMatrixInverse);
    this.pass(this.mVol, this.vol);
    this.bounce();
    const bl = this.blur.bind(this);
    const b = this.b,
      L = this.lowW / this.k,
      H = this.lowH / this.k;
    bl(this.vol, this.volB, 2 / L, 0);
    bl(this.volB, this.vol, 0, 2 / H);
    // --- composite. Bloom reads scene and effects separately so neither pass needs a copy.
    this.glow(1.15, this.main.textures[0], false);
    this.glow(0.35, this.fx.texture, true);
    bl(this.pick, b[1], 2 / L, 0);
    bl(b[1], b[0], 0, 2 / H);
    bl(b[0], b[3], 4 / L, 0);
    bl(b[3], b[2], 0, 4 / H);
    bl(b[2], b[5], 8 / L, 0);
    bl(b[5], b[4], 0, 8 / H);
    this.mix(b[0].texture, b[2].texture, b[4].texture);
    this.pass(this.mComp, this.out);
    const u = this.mUp.uniforms;
    u.uT.value = this.out.texture;
    u.uLow.value.set(this.lowW, this.lowH);
    u.uScale.value = this.scale;
    u.uSharp.value = this.scale > 1 ? 0.12 : 0;
    this.pass(this.mUp, null);
  }
  private finishLite() {
    const [a, b] = this.b;
    G.uGIOn.value = 0;
    this.glow(1.15, this.main.textures[0], false);
    this.glow(0.35, this.fx.texture, true);
    this.blur(this.pick, b, 2.4 / b.width, 0);
    this.blur(b, a, 0, 2.4 / a.height);
    this.mix(a.texture, null, null);
    this.pass(this.mLite, null);
  }
  /** What the last look at the colours needs to know. */
  private mix(b1: THREE.Texture, b2: THREE.Texture | null, b3: THREE.Texture | null) {
    const C = this.mComp.uniforms;
    C.uCol.value = this.main.textures[0];
    C.uNrm.value = this.main.textures[1];
    C.uFx.value = this.fx.texture;
    C.uVol.value = this.vol.texture;
    C.uB1.value = b1;
    C.uB2.value = b2;
    C.uB3.value = b3;
    C.uHurt.value = this.hurt;
    C.uLow.value = Math.min(1.2, this.low + this.hush);
    C.uFade.value = this.fade;
    C.uFlashW.value = this.flash * this.flashMax;
    C.uExp.value = this.exp * this.bright;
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
   * A kept shader is only found again while three.js knows its source, and it forgets the source with the last material.
   * So one stand-in material per source stays for good. Without it every trip would leave three dead shaders behind.
   */
  private hold(scene: THREE.Scene) {
    const swapped: [THREE.Mesh, THREE.Material][] = [];
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh,
        m = mesh.material as THREE.ShaderMaterial;
      if (!m?.isShaderMaterial || this.held.has(m.vertexShader + m.fragmentShader)) return;
      this.held.add(m.vertexShader + m.fragmentShader);
      // The stand-in must not hold on to textures.
      const u = m.uniforms;
      m.uniforms = {};
      const stand = m.clone();
      m.uniforms = u;
      swapped.push([mesh, m]);
      mesh.material = stand;
    });
    if (swapped.length) this.renderer.compile(scene, this.cam);
    for (const [mesh, m] of swapped) mesh.material = m;
  }
  /**
   * Draw one of everything a map can show while the screen is still black. Compiling and uploading then happens
   * during loading and never during a fight. All shaders are requested first, so the driver can work in parallel.
   */
  warm(scene: THREE.Scene, extra: THREE.Object3D) {
    const back = this.expose(scene, extra);
    this.hold(scene);
    const was = this.fade;
    this.fade = 1;
    this.render(scene);
    this.fade = was;
    back();
  }
  /** Ask for all the shaders of a place without waiting for any of them. */
  request(scene: THREE.Scene, extra: THREE.Object3D) {
    this.expose(scene, extra)();
  }
  /** Every shader asked for is ready to draw with. */
  get ready() {
    return (this.renderer.info.programs ?? []).every((p) => (p as unknown as { isReady(): boolean }).isReady());
  }
  private expose(scene: THREE.Scene, extra: THREE.Object3D) {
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
    return () => {
      for (const o of cull) o.frustumCulled = true;
      for (const o of hidden) o.visible = false;
      extra.removeFromParent();
    };
  }

  /** 0 low, 1 medium, 2 high */
  setQuality(q: number) {
    if (q !== this.quality) this.stir();
    this.quality = q;
    this.resize();
    this.mVol.uniforms.uSteps.value = [8, 10, this.mobile ? 10 : 16][q];
    this.mGi.uniforms.uTaps.value = this.mobile || q < 2 ? 9 : 12;
    G.uLamps.value = this.mobile || q < 2 ? 2 : 4;
    this.mGi.uniforms.uWalk.value = this.mobile || q < 2 ? 7 : 9;
    const n = [1024, this.mobile ? 1280 : 1536, this.mobile ? 1280 : 3072][q];
    if (n !== this.shadow.width) {
      this.makeShadow(n);
      this.stir();
    }
  }
  setRes(r: number) {
    if (r !== this.res) {
      this.res = r;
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
      samples: 4,
    });
    const g = new THREE.Group();
    g.add(mesh);
    g.position.copy(at);
    s.add(g);
    // Seen from where the hero is always seen from, also on the title screen with its low camera
    const { yaw, pitch } = this;
    this.yaw = Math.PI / 4;
    this.pitch = PITCH;
    this.axes();
    c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(this.right, this.up, this.view));
    c.position.copy(at).addScaledVector(this.view, 10);
    c.layers.enableAll();
    const r = this.renderer;
    r.setRenderTarget(t);
    r.setClearColor(0, 0);
    r.clear();
    // The same studio light on every map, so steel is steel and not the colour of the evening
    const was = STUDIO.map(([k, v]) => {
      const u = G[k].value as THREE.Color,
        old = u.clone();
      u.setRGB(...v);
      return old;
    });
    // Nor is this a place where walls open around the hero, or where a mirror cuts the world off
    const see = G.uHeroPx.value.z,
      clip = G.uClipY.value;
    G.uHeroPx.value.z = -1;
    G.uClipY.value = -99;
    r.render(s, c);
    G.uHeroPx.value.z = see;
    G.uClipY.value = clip;
    STUDIO.forEach(([k], i) => (G[k].value as THREE.Color).copy(was[i]));
    r.setRenderTarget(null);
    this.yaw = yaw;
    this.pitch = pitch;
    this.axes();
    return t;
  }
}
