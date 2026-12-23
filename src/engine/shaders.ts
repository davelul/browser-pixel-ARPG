import { CELL_TEXELS, LAMP_ID, LAMP_REACH, MAX_FEET, MAX_LIGHTS, MAX_PUSH, MAX_RIPPLES } from './globals';

export const NOISE = /* glsl */ `
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
uniform sampler2D uNoise;
/** Value noise. The random grid is baked (noiseTexture), so one filtered lookup replaces four hashes. */
float noise(vec2 p){ vec2 i=floor(p),f=p-i; return textureLod(uNoise,(i+f*f*(3.-2.*f)+.5)/256.,0.).r; }
float fbm(vec2 p){ return noise(p)*.5+noise(p*2.03+7.1)*.3+noise(p*4.1+3.7)*.2; }
/** n shades with soft transitions, for painted surfaces. */
float band(float x,float n){ x*=n; float i=floor(x); return (i+smoothstep(.12,.88,x-i)-.5)/n; }
`;

/** Only for fragment shaders. */
export const CUT = /* glsl */ `
/** step() whose edge is as wide as the pixel, so it never turns into a staircase. */
float cut(float e,float x){ x-=e; float w=fwidth(x)*.75+1e-5; return smoothstep(-w,w,x); }
`;

/** Grass tint, shared by the terrain and the blades so they melt together. */
export const GRASSCOL = /* glsl */ `
uniform vec3 uGrassA,uGrassB,uGrassC;
vec3 grassCol(vec2 p){
  float n=fbm(p*.33+4.), m=noise(p*1.7);
  vec3 c=mix(uGrassA,uGrassB,smoothstep(.3,.65,n));
  return mix(c,uGrassC,smoothstep(.55,.8,n+m*.18));
}`;

/** Light, shadow and fog. Works in vertex shaders too, for small things that need no detail inside. */
const LIGHT = /* glsl */ `
precision highp float;
precision highp int;
uniform float uTime,uPPM; uniform vec3 uSunDir,uSunCol,uAmbHi,uAmbLo,uFog,uView,uEnvLo,uEnvHi,uMoss;
uniform vec2 uPix; uniform mat4 uShadowMat; uniform highp sampler2DShadow uShadowMap; uniform float uShadowPx;
uniform vec4 uLP[${MAX_LIGHTS}],uSeat; uniform vec3 uLC[${MAX_LIGHTS}]; uniform float uClipY;
uniform sampler2D uLampCells; uniform highp sampler2D uLampData; uniform vec2 uLampSide;
uniform vec4 uRip[${MAX_RIPPLES}],uFogR,uKind; uniform vec2 uRes; uniform vec3 uHero,uHeroPx;
uniform sampler2D uArea; uniform float uAreaSize; uniform vec4 uMood;
uniform sampler2D uSoft,uGI,uLV; uniform mat4 uGIMat; uniform float uGIOn,uLite; uniform vec4 uLS;
${NOISE}
/** x = ground height, y = metres to the edge of the walkable ground, negative inside. */
vec2 areaAt(vec2 p){ return texture(uArea,p/uAreaSize+.5).rg; }
float cloudAt(vec2 p){ if(uLite>.5) return 1.-uMood.x*.4; return uMood.x>0.?1.-uMood.x*smoothstep(.42,.72,noise(p*.055+uTime*vec2(.035,.02))*.7+noise(p*.16-uTime*vec2(.03,.05))*.3):1.; }
/**
 * Sun shadow, 1 in the light. Close to what casts it the edge is crisp, further away it widens the way a real one does.
 * uSoft is a blurred copy of the shadow map: how much is covered, then depth and depth squared. Together they tell how far
 * away the thing in the way is, and how much of the sun it hides.
 */
float shadowAt(vec3 p){
  vec3 c=(uShadowMat*vec4(p,1.)).xyz*.5+.5; c.z-=.0008;
  if(c.x<0.||c.y<0.||c.x>1.||c.y>1.) return 1.;
  if(uLite>.5) return texture(uShadowMap,c);
  // Most of a picture is either in the open or in the wide shade of something far away. Both are settled by one lookup.
  vec3 m=textureLod(uSoft,c.xy,0.).rgb; if(m.r>=0.&&m.r<.0004) return 1.;
  float far=1.,w=0.;
  if(m.r>.01){ float z=m.g/m.r,d=(c.z-.5)*89.-z;
    if(d>.05){ float v=max(m.b/m.r-z*z,.03),q=v/(v+d*d); far=1.-m.r*(1.-clamp((q-.1)/.9,0.,1.)); far=smoothstep(.34,.96,far); // firmer than a plain blur, so leaves still draw patterns
      w=smoothstep(.7,3.4,(v+d*d)/d); if(w>.99) return far; } }
  float o=uShadowPx*.75;
  float near=(texture(uShadowMap,c+vec3(o,o,0))+texture(uShadowMap,c+vec3(-o,o,0))+texture(uShadowMap,c+vec3(o,-o,0))+texture(uShadowMap,c+vec3(-o,-o,0)))*.25;
  return mix(near,far,w);
}
/**
 * Light that reaches a place by way of other surfaces, and in w how open it is to the sky. lv tells how much of each of the
 * first lamps gets here past whatever stands in the way. Both were found on the last picture.
 */
vec4 bounceAt(vec3 P,out vec4 lv){
  lv=vec4(1); if(uGIOn<.5||uClipY>-50.) return vec4(0,0,0,1);
  vec2 u=(uGIMat*vec4(P,1.)).xy*.5+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return vec4(0,0,0,1);
  if(uLS.x+uLS.y+uLS.z+uLS.w>0.) lv=mix(lv,textureLod(uLV,u,0.),uLS);
  return textureLod(uGI,u,0.);
}
#define LAMPS ${MAX_LIGHTS + 4 * CELL_TEXELS}
/**
 * Light number i at a place: first the few that move or flare up, then every lamp of the map that reaches here. The lamps
 * are looked up by place and not picked by distance to the hero, so none of them ever goes out while you run past.
 */
bool lamp(inout int i,vec2 p,out vec4 at,out vec3 c,out float id){
  if(i<${MAX_LIGHTS}){ at=uLP[i]; if(at.w>=.01){ c=uLC[i]; id=float(i); return true; } i=${MAX_LIGHTS}; }
  int k=i-${MAX_LIGHTS}; vec2 g=floor((p/uLampSide.x+.5)*uLampSide.y); if(g.x<0.||g.y<0.||g.x>=uLampSide.y||g.y>=uLampSide.y) return false;
  int n=int(texelFetch(uLampCells,ivec2(int(g.x)*${CELL_TEXELS}+k/4,int(g.y)),0)[k&3]*255.+.5); if(n==0) return false;
  at=texelFetch(uLampData,ivec2(n-1,0),0); vec4 d=texelFetch(uLampData,ivec2(n-1,1),0);
  c=d.rgb*(1.+sin(uTime*3.+at.w*9.)*d.a); id=float(${LAMP_ID}+n-1); return true;
}
/** What is left of a light after the shadows, for the four that throw them. */
float past(float id,vec4 lv){ return 1.-dot(vec4(equal(vec4(id),uSeat)),1.-lv); }
vec3 envCol(vec3 R){
  float tree=noise(vec2(atan(R.z,R.x)*5.,R.y*3.))*.45;
  vec3 c=mix(uEnvLo,uEnvHi,smoothstep(.15,.75,R.y+tree-.12));
  float s=max(dot(R,uSunDir),0.);
  return c+uSunCol*(pow(s,10.)*.45+pow(s,60.)*1.6);
}
/** Light on a matt surface of colour 1, without the shadow map: x what always reaches it, y what the sun adds. */
void matt(vec3 N,vec3 P,float trans,float ao,out vec3 base,out vec3 sun){
  vec4 lv,gi=bounceAt(P,lv); base=mix(uAmbLo,uAmbHi,N.y*.5+.5)*ao*mix(1.,gi.a,.8)+gi.rgb; vec3 pl=vec3(0);
  for(int i=0;i<LAMPS;i++){ vec4 lp; vec3 lc; float id; if(!lamp(i,P.xz,lp,lc,id)) break; vec3 d=lp.xyz-P; float a=max(0.,1.-dot(d,d)/(lp.w*lp.w)); if(a<=0.) continue; a*=past(id,lv); pl+=lc*a*a*(dot(N,normalize(d))*.6+.4); }
  base+=max(pl,0.)*1.35/max(1.35,max(pl.r,max(pl.g,pl.b)));
  float k=max(smoothstep(-.08,.85,dot(N,uSunDir)),trans)*cloudAt(P.xz),rim=pow(1.-max(dot(N,uView),0.),3.);
  sun=uSunCol*(k+smoothstep(.22,.62,rim)*max(0.,dot(N,uSunDir)+.35)*.55);
}
/** What shade() found out about its place, for surfaces that add a shine of their own. */
vec4 seenLamps; float seenOpen;
/** Soft cel lighting: sun + shadow map + sky ambient + point lights. */
vec3 shade(vec3 alb,vec3 N,vec3 P,float metal,float gloss,float trans,float ao){
  if(uLite>.5){ // the same light without bounce, glints and mirrored surroundings
    float sh=shadowAt(P+N*.05),nl=dot(N,uSunDir); vec3 pl=vec3(0); seenLamps=vec4(1); seenOpen=1.;
    for(int i=0;i<LAMPS;i++){ vec4 lp; vec3 lc; float id; if(!lamp(i,P.xz,lp,lc,id)) break; vec3 d=lp.xyz-P; float q=dot(d,d),a=1.-q/(lp.w*lp.w); if(a>0.) pl+=lc*max(0.,a*a*(dot(N,d)*inversesqrt(q+1e-4)*.6+.4)); }
    pl*=1.35/max(1.35,max(pl.r,max(pl.g,pl.b)));
    vec3 c=alb*(mix(uAmbLo,uAmbHi,N.y*.5+.5)*ao+uSunCol*max(smoothstep(-.08,.85,nl),trans)*sh*(1.-uMood.x*.4)+pl);
    if(metal+gloss>.1){ float s=pow(max(dot(N,normalize(uSunDir+uView)),0.),mix(14.,80.,gloss)); c=mix(c,c*.35+(alb*1.15+.04)*(mix(uEnvLo,uEnvHi,smoothstep(.0,.9,N.y))+pl*.7)*1.5,metal); c+=uSunCol*smoothstep(.28,.62,s)*gloss*sh*.9; }
    float rim=1.-max(dot(N,uView),0.); return c+alb*uSunCol*smoothstep(.22,.62,rim*rim*rim)*max(0.,nl+.35)*sh*.55;
  }
  float sh=shadowAt(P+N*.05);
  float k=smoothstep(-.08,.85,dot(N,uSunDir));
  k=max(k,trans)*sh*cloudAt(P.xz);
  vec4 lv,gi=bounceAt(P,lv); ao*=gi.a; seenLamps=lv; seenOpen=gi.a;
  vec3 lit=mix(uAmbLo,uAmbHi,N.y*.5+.5)*ao+gi.rgb+uSunCol*k*(.6+.4*gi.a);
  vec3 pl=vec3(0),all=vec3(0),glint=vec3(0);
  for(int i=0;i<LAMPS;i++){ vec4 lp; vec3 lc; float id; if(!lamp(i,P.xz,lp,lc,id)) break; 
    vec3 d=lp.xyz-P; float a=max(0.,1.-dot(d,d)/(lp.w*lp.w));
    if(a<=0.) continue;
    d=normalize(d); a*=a;
    vec3 q=lc*max(0.,a*(dot(N,d)*.6+.4)); float o=past(id,lv); all+=q; pl+=q*o;
    // Only real lamps and lights with a shadow leave a glint, not the light that follows a hero
    float g=i<${MAX_LIGHTS}?dot(vec4(equal(vec4(id),uSeat)),uLS):1.;
    if(gloss>.04&&g*a*o>.002){ float m=dot(N,normalize(d+uView)); if(m>.7) glint+=lc*g*a*o*pow(m,mix(20.,120.,gloss)); }
  }
  // Where many lamps meet the sum is held back. What the shadows take away must not count, or they would fill up again.
  pl*=(.15+.85*gi.a)*1.35/max(1.35,max(all.r,max(all.g,all.b)));
  vec3 c=alb*(lit+pl);
  vec3 H=normalize(uSunDir+uView);
  float s=pow(max(dot(N,H),0.),mix(14.,80.,gloss));
  if(metal>0.){
    vec3 e=envCol(reflect(-uView,N))*(.45+.55*sh)*(.4+.6*gi.a)+pl*.7+gi.rgb;
    c=mix(c,c*.35+(alb*1.15+.04)*e*1.5,metal);
  }
  c+=uSunCol*smoothstep(.28,.62,s)*gloss*sh*.9+glint*gloss*.8;
  float rim=pow(1.-max(dot(N,uView),0.),3.);
  c+=alb*uSunCol*smoothstep(.22,.62,rim)*max(0.,dot(N,uSunDir)+.35)*sh*.55;
  return c;
}
vec3 fogged(vec3 c,vec3 P){
  vec2 A=areaAt(P.xz); float d=A.y+uFogR.w;
  float f=smoothstep(uFogR.x,uFogR.y,d)*uFogR.z;
  vec2 v=uAreaSize<89.?normalize(P.xz+.001):(P.xz-uHero.xz)/(length(P.xz-uHero.xz)+8.);
  float s=max(0.,dot(v,normalize(uSunDir.xz)));
  vec3 fc=uFog+uSunCol*.085*s*s;
  c=mix(c,fc,f*(1.-smoothstep(3.,14.,P.y)*.25));
  if(uMood.y>0.){ // low mist that pools on the ground and thickens towards the trees
    float m=noise(P.xz*.21+uTime*vec2(.09,.05))*.62+noise(P.xz*.57-uTime*vec2(.07,.11))*.38;
    m=smoothstep(.5,.92,m+smoothstep(-6.,3.,A.y)*.3)*exp(-max(0.,P.y-A.x)/uMood.z)*uMood.y;
    m=m; c=mix(c,uFog*1.7+uAmbHi*.3+uSunCol*.04,clamp(m,0.,.62));
  }
  return c;
}
`;
export const COMMON = /* glsl */ `${LIGHT}${CUT}
/** Opens a round window when walls and roofs would hide the hero. Returns the shade along its edge. */
float cutaway(){
  if(uClipY>-50.||gl_FragCoord.z>uHeroPx.z) return 1.;
  float d=length((gl_FragCoord.xy-uHeroPx.xy)/uPPM-vec2(0,.65));
  if(d<1.6) discard;
  return .45+.55*smoothstep(1.6,1.75,d);
}
/** burn, freeze, shock overlays for anything that can carry a status effect. */
vec3 statusFx(vec3 c,vec3 P,vec3 N,vec4 f){
  if(f.y>0.){ vec3 ice=vec3(.25,.55,.9)*(dot(c,vec3(.33))*1.5+.22)+vec3(.45,.8,1.1)*pow(1.-max(dot(N,uView),0.),2.)*.9; ice+=cut(.76,noise(P.xy*11.+P.z*7.))*.4; c=mix(c,ice,f.y*.88); }
  if(f.x>0.){ float n=noise(vec2((P.x+P.z)*6.,P.y*6.-uTime*4.)); c+=vec3(2.6,.8,.12)*cut(.62,n)*f.x*.7+vec3(.4,.08,0.)*f.x; }
  if(f.z>0.){ float n=cut(.86,noise(vec2((P.x-P.z)*7.,P.y*6.+floor(uTime*18.)*3.7))); c+=vec3(1.1,1.4,3.4)*n*f.z; }
  return c;
}
`;

export const FRAG_OUT = /* glsl */ `
layout(location=0) out vec4 oCol;
layout(location=1) out vec4 oNrm;
void put(vec3 c,vec3 N,float edge){ if(!(c.r+c.g+c.b>=0.)) c=vec3(0); oCol=vec4(c,1.); oNrm=vec4(N*.5+.5,edge); }
`;

const XFORM = /* glsl */ `
#ifdef BONES
attribute float aBone; uniform mat4 uBones[BONES];
#endif
mat4 wm(){
#ifdef BONES
  return modelMatrix*uBones[int(aBone+.5)];
#elif defined(USE_INSTANCING)
  return modelMatrix*instanceMatrix;
#else
  return modelMatrix;
#endif
}
vec3 wnrm(mat4 M,vec3 n){ mat3 m=mat3(M); vec3 s=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])); return normalize(m*(n/max(s,vec3(1e-6)))); }
`;

export const solidVert = /* glsl */ `
attribute vec3 aCol; attribute vec4 aMat;
varying vec3 vP,vN,vCol,vL,vLN; varying vec4 vMat; flat varying float vPat;
uniform float uTime;
${XFORM}
void main(){
  mat4 M=wm(); vec4 w=M*vec4(position,1.);
  w.x+=aMat.w*sin(uTime*1.6+w.x*.7+w.z)*.07; w.z+=aMat.w*cos(uTime*1.3+w.z*.8)*.05;
  vP=w.xyz; vL=position; vN=wnrm(M,normal); vLN=normal; vCol=aCol; vMat=aMat; vPat=aMat.z;
  #ifdef USE_INSTANCING_COLOR
  vCol*=instanceColor;
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

/** aMat = (metal, emissive, pattern, wind). Patterns are procedural surface detail, see PAT in util.ts. */
export const solidFrag = /* glsl */ `
${COMMON}${FRAG_OUT}
in vec3 vP,vN,vCol,vL,vLN; in vec4 vMat; flat in float vPat;
uniform vec3 uTrim,uBlade,uFlashCol,uCloth,uMetal,uGlow; uniform vec3 uRim; uniform float uDot,uFlash,uEdge,uCut,uInk; uniform vec4 uFx;
/** Round stars on a grid that stays put on the screen, 26 cells to the metre. */
float stars(float few,out float h){ vec2 u=(gl_FragCoord.xy+uPix)*26./uPPM; h=hash(floor(u)); return h>few?1.8*smoothstep(.5,.1,length(fract(u)-.5)):0.; }
/** Surface coordinates that follow walls and slopes at any heading. */
/** Noise on a surface of any shape: three views of the baked noise, weighed by where the surface points. */
float skin(vec3 p,vec3 w){ return noise(p.xy+p.z*.31)*w.z+noise(p.zy+p.x*.27+5.)*w.x+noise(p.xz+p.y*.29+9.)*w.y; }
/** Streaks that run down a surface: k across, y along. */
float comb(float k,float y,vec3 w){ return (noise(vec2(vL.x*k,y))*w.z+noise(vec2(vL.z*k+7.,y))*w.x+noise(vec2(vL.x*k+3.,vL.z*4.))*w.y); }
/** Tilts the normal as if the surface rose by h metres. The slope is limited, so jumps in h leave no lines, and fades out along the outline.
 * Leave thin cracks out of h: a line narrower than two pixels turns into dots. */
vec3 raise(vec3 N,float h){ vec3 a=dFdx(vP),b=dFdy(vP),p=cross(b,N),q=cross(N,a); float d=dot(a,p),k=.8*(length(a)+length(b)),f=smoothstep(.05,.4,dot(N,uView)); return normalize(max(abs(d),.6*length(cross(a,b)))*N-f*sign(d)*(clamp(dFdx(h),-k,k)*p+clamp(dFdy(h),-k,k)*q)); }
/** Bent outwards above 0, inwards below. Edges wear bright and hollows gather dirt. */
float bend(vec3 N){ vec3 a=dFdx(vP),b=dFdy(vP); return clamp((dot(dFdx(N),a)+dot(dFdy(N),b))/(dot(a,a)+dot(b,b)+1e-7)*.05,-1.,1.)*smoothstep(.05,.35,dot(N,uView)); }
vec2 wallUV(vec3 P,vec3 N){ if(abs(N.y)>.92) return P.xz; vec2 t=normalize(vec2(N.z,-N.x)); return vec2(dot(P.xz,t),P.y/max(.35,sqrt(1.-N.y*N.y))); }
void main(){
  if(vP.y<uClipY) discard;
  if(uFx.w>.97) discard;
  float win=uCut>.5&&vP.y>.55?cutaway():1.; bool town=abs(uKind.x-5.)<.5;
  vec3 N=normalize(vN),alb=vCol; float metal=vMat.x,emis=vMat.y,gloss=metal*.8,ao=1.; int pat=int(vPat+.5);
  vec3 add=vec3(0);
  if(pat==1){ // bark
    float a=atan(vL.z,vL.x)*4.;
    float n=noise(vec2(a*2.,vP.y*1.1))*.6+noise(vec2(a*5.,vP.y*3.))*.25+noise(vec2(a*11.,vP.y*5.))*.15;
    alb*=.5+.95*band(n,5.); alb*=1.-.45*cut(abs(noise(vec2(a*3.2,vP.y*1.4+9.))-.5),.035);
    float m=smoothstep(.45,.6,noise(vP.xz*2.+vP.y*.8)+max(0.,N.y)*.5-vP.y*.07);
    alb=mix(alb,uMoss*.75,band(m,3.));
    ao=.55+.45*smoothstep(-.1,1.,vP.y);
  } else if(pat==2){ // weathered stone
    vec2 u=wallUV(vP,N); float n=fbm(vP.xz*2.6+vP.y*1.9); alb*=.7+.6*band(n,6.);
    alb*=1.-(town?.16:.4)*cut(abs(noise(u*2.7+5.)-.5),town?.012:.022); alb*=.93+.16*cut(.62,noise(u*17.));
    float m=smoothstep(.5,.62,noise(vP.xz*1.7+3.)*.55+N.y*(town?.05:.4)+noise(u*7.)*.08);
    alb=mix(alb,uMoss*(.8+.3*cut(.5,noise(u*13.))),band(m,3.));
    ao=.6+.4*smoothstep(-.1,.5,vP.y);
  } else if(pat==3||pat==11){ // woven cloth, 11 takes the wearer's colour
    if(pat==11) alb=uCloth*(dot(vCol,vec3(.6)));
    vec2 u=vec2(vL.x+vL.z*.8,vL.y-vL.z*.35)*62.; float tw=smoothstep(.15,.85,abs(fract(u.x*.5+floor(u.y)*.25)*2.-1.)),th=smoothstep(.0,.35,fract(u.y)); float fine=1.-smoothstep(.2,.55,max(fwidth(u.x),fwidth(u.y))); // twill, gone where it is too small to see
    alb*=.88+.16*mix(.33,tw*th,fine); alb*=.82+.34*noise(vL.xy*5.+vL.z*4.); float fz=pow(1.-max(dot(N,uView),0.),2.); alb*=1.+.45*fz;
  } else if(pat==0&&metal>.5){ // hammered and brushed plate, with the odd scratch
    float n=noise(vL.xy*9.+vL.z*8.),b=noise(vec2(vL.x*14.+vL.z*11.,vL.y*70.)); alb*=.80+.22*n+.18*b; N=normalize(N+(vec3(n,b,noise(vL.zy*11.+3.))-.5)*.13); alb*=1.+.3*smoothstep(.035,.0,abs(noise(vL.yx*vec2(6.,17.)+vL.z*9.)-.5))*cut(.6,n);
  } else if(pat==4){ alb=uTrim; }
  else if(pat==5){ add=uBlade*(.8+.2*sin(uTime*5.+vL.y*9.)); alb=mix(alb,uBlade*.5+.5,.35); }
  else if(pat==6){ add=vCol*emis*(.75+.25*sin(uTime*2.2+vP.x)); }
  else if(pat==16){ alb=uMetal*dot(vCol,vec3(.5)); float n=noise(vL.xy*13.+vL.z*11.); alb*=.88+.22*band(n,3.); alb*=1.-.35*cut(abs(noise(vL.yz*4.+vL.x*3.)-.5),.018); }
  else if(pat==7){ // roof shingles
    vec2 u=wallUV(vP,N)*vec2(3.1,3.4); float row=floor(u.y); u.x+=mod(row,2.)*.5+hash(vec2(row,3.))*.2; vec2 id=vec2(floor(u.x),row),f=fract(u);
    float r=hash(id); alb*=.62+.62*band(r,4.); alb*=.55+.45*smoothstep(.0,.35,f.y); alb*=1.-.5*cut(f.x,.07); alb*=1.+.25*cut(.86,f.y);
    N=normalize(N+vec3(r-.5,0.,hash(id+4.)-.5)*.22); alb=mix(alb,uMoss*.8,cut(.80,noise(vP.xz*1.3+7.)+r*.12)*.8);
  } else if(pat==8){ // planks
    vec2 u=wallUV(vP,N); float q=u.y*4.2; float id=floor(q); float g=noise(vec2(u.x*3.+id*7.,u.y*26.)); alb*=.72+.42*band(g,4.); alb*=.85+.3*hash(vec2(id,1.)); alb*=1.-.55*cut(fract(q),.09);
  } else if(pat==9){ // plaster
    vec2 u=wallUV(vP,N); alb*=.86+.2*band(fbm(u*2.3),5.); alb*=1.-.22*smoothstep(1.,.0,vP.y); alb*=1.-.3*cut(abs(noise(u*1.9+3.)-.5),.012); ao=.7+.3*smoothstep(0.,.7,vP.y);
  } else if(pat==10){ // masonry
    vec2 u=wallUV(vP,N)*vec2(1.9,3.2); float row=floor(u.y); u.x+=mod(row,2.)*.5; vec2 id=vec2(floor(u.x),row),f=fract(u); float r=hash(id); alb*=.7+.5*band(r,4.); alb*=.92+.16*noise(u*7.);
    float e=cut(f.x,.07)+cut(f.y,.12); alb*=1.-.5*min(e,1.); N=normalize(N+vec3(r-.5)*.16); alb=mix(alb,uMoss,cut(.72,noise(vP.xz*1.6+vP.y*.7)+N.y*(town?.02:.2))*(town?.45:.7)); ao=.65+.35*smoothstep(-.1,.7,vP.y);
  } else if(pat==12){ // bone
    vec3 w=vLN*vLN; w/=w.x+w.y+w.z+1e-4; float n=skin(vL*8.,w),t=skin(vL*26.,w),k=1.-smoothstep(.0,.028,abs(skin(vL*5.+2.,w)-.5)),cv=bend(N); alb*=.74+.3*n+.14*t; alb*=1.-.5*k; alb*=1.+.45*max(cv,0.)-.35*max(-cv,0.); alb=mix(alb,alb*vec3(.8,.62,.42),smoothstep(.55,.75,n)*.5); N=raise(N,n*.008+t*.003); gloss=max(gloss,.22);
  } else if(pat==13){ // cooling magma, emissive in the cracks
    vec2 u=vL.xy*4.+vL.z*3.; float n=abs(noise(u)-.5)+abs(noise(u*2.3+4.)-.5)*.4; float k=1.-smoothstep(.05,.13,n); alb*=.7+.5*band(fbm(u*1.7),4.); add=uGlow*k*(.75+.35*sin(uTime*3.+vL.y*4.));
  } else if(pat==14){ // fungus with spots
    vec2 u=vec2(atan(vL.z,vL.x)*1.6,vL.y*5.); vec2 id=floor(u*1.6),f=fract(u*1.6)-.5; float r=hash(id); float s=cut(length(f-(hash2(id)-.5)*.4),.14+.14*r)*cut(.35,r); alb*=.82+.3*noise(u*5.); alb=mix(alb,vec3(.85,.8,.62),s); add=uGlow*s*emis; alb*=.7+.3*cut(0.,vLN.y);
  } else if(pat==15){ // void skin, a window into a starfield
    float h=0.,st=stars(.992,h)*(.5+.5*sin(uTime*3.+h*4000.)); alb*=.5+.5*fbm(vL.xy*3.+uTime*.2); add=uGlow*(st*1.6+pow(1.-max(dot(N,uView),0.),3.)*.8);
  } else if(pat==17){ // lit window
    vec2 u=wallUV(vP,N); float b=.82+.18*noise(vec2(uTime*2.,vP.x+vP.z)); add=vCol*emis*b*(.75+.4*noise(u*3.)); alb*=.2;
  } else if(pat==18){ alb*=.82+.32*band(noise(vL.xy*8.+vL.z*6.),4.); }
  else if(pat==19){ // clear ice: deep inside, bright along the edges
    float n=noise(vP.xz*1.7+vP.y*2.1),k=abs(noise(vP.xz*2.6-vP.y*1.9+7.)-.5); alb*=.62+.6*band(n,5.); alb=mix(alb,vec3(.86,.95,1.),cut(k,.03)*.55);
    add=alb*pow(1.-max(dot(N,uView),0.),2.2)*(uAmbHi*2.4+uSunCol*.12); alb=mix(alb,uMoss,smoothstep(.62,.78,N.y*.75+n*.3)*.8); gloss=.85;
  } else if(pat==20){ // polished marble with veins
    float w=fbm(vP.xz*1.3+vP.y*.9)*2.2; float v=abs(noise(vec2(vP.x*.9+w,vP.z*.9+vP.y*.8-w))-.5); alb*=.86+.2*band(fbm(vP.xz*2.+vP.y),4.); alb*=1.-.42*smoothstep(.05,.0,v); alb*=1.-.3*cut(abs(noise(vP.xz*2.3+vP.y*1.7+30.)-.5),.012);
    alb=mix(alb,uMoss,smoothstep(.62,.72,noise(vP.xz*1.4+9.)*.5+N.y*.36)*.6); gloss=.45; ao=.62+.38*smoothstep(-.1,.6,vP.y);
  } else if(pat==21){ // sandstone cut with rows of signs
    vec2 u=wallUV(vP,N); alb*=.8+.35*band(fbm(vP.xz*2.2+vP.y*1.5),5.); alb*=1.-.3*cut(fract(u.y*1.15),.05);
    vec2 q=u*vec2(3.4,3.45),id=floor(q),f=fract(q)-.5; float h=hash(id),row=mod(id.y,3.); if(row<1.5&&abs(N.y)<.6){ float g=h<.25?abs(length(f)-.22):h<.5?max(abs(f.x)-.05,abs(f.y)-.32):h<.75?min(max(abs(f.x)-.26,abs(f.y)-.04),max(abs(f.x-.1)-.05,abs(f.y)-.26)):abs(abs(f.x)+f.y-.1); alb*=1.-.42*cut(g,.05)*cut(.12,hash(id+3.)); }
    alb=mix(alb,uMoss,smoothstep(.62,.76,N.y*.6+noise(vP.xz*1.6)*.42)); ao=.6+.4*smoothstep(-.1,.8,vP.y);
  } else if(pat==22){ // needles under a load of snow
    float an=atan(vL.z,vL.x),lay=fract((vL.y-.75)/.78),n=noise(vec2(an*16.,vL.y*3.+an*2.)),lump=noise(vec2(an*4.,floor(vL.y/.78)*7.)); alb*=.45+.95*band(n,4.); alb*=.62+.5*smoothstep(.0,.35,lay); alb=mix(alb,uMoss*(.86+.2*lump),smoothstep(.02,.10,lay-.34-lump*.42+(n-.5)*.3)*smoothstep(-.1,.25,N.y)); ao=.55+.45*smoothstep(0.,1.4,vP.y);
  } else if(pat==23){ // roof tiles with round ends, laid in courses
    vec2 q=vMat.xy; float row=floor(q.y); q.x+=mod(row,2.)*.5; vec2 id=vec2(floor(q.x),row),f=fract(q); float h=hash(id),k=hash(id+31.); metal=emis=gloss=0.;
    float low=max(0.,.42-f.y)/.42,e=length(vec2((f.x-.5)*2.,low*.92)); // 1 along the rounded foot
    alb*=.74+.5*h; alb=mix(alb,alb*vec3(1.22,1.0,.8),k*.5); alb*=.80+.34*f.y; alb*=1.-.62*cut(.97,e); alb*=1.+.3*smoothstep(.72,.9,e)*(1.-smoothstep(.9,.97,e))*step(.001,low);
    alb*=.93+.14*noise(vP.xz*9.+vP.y*7.); alb=mix(alb,uMoss*.9,cut(.77,noise(vP.xz*.9+7.)+h*.14)*.55);
    N=normalize(N+vec3(h-.5,0.,k-.5)*.26+vec3((f.x-.5)*.5,0.,-(f.x-.5)*.5)); gloss=.1;
  } else if(pat==24){ // leaded panes, warmest low down, with the odd shape inside
    vec2 u=wallUV(vP,N)*vec2(5.2,3.9); vec2 g=vec2(u.x+u.y,u.x-u.y),f=abs(fract(g)-.5); float lead=cut(.455,max(f.x,f.y)),h=hash(floor(g));
    float b=.90+.10*noise(vec2(uTime*2.,vP.x+vP.z)); add=vCol*emis*b*(.62+.5*noise(u*.42+3.)+.24*h)*(1.-lead*.86); alb*=.12; N=normalize(N+vec3(h-.5,0.,.5-h)*.2); gloss=.5;
  } else if(pat==25){ // lantern glass
    float c=max(dot(N,uView),0.),b=.92+.08*sin(uTime*7.+vP.x*5.+vP.z*3.); add=mix(vCol*vec3(1.,.55,.3)*.75,vCol*vCol*1.25+.12,smoothstep(.35,.98,c))*emis*b; alb*=.1;
  } else if(pat==26){ // water in a basin
    vec2 q=vP.xz; float a=noise(q*3.+uTime*vec2(.5,.35)),t=noise(q*5.3-uTime*vec2(.4,.6)); N=normalize(vec3((a-.5)*.32,1.,(t-.5)*.32));
    float cau=pow(1.-abs(noise(q*3.6+uTime*.6)-noise(q*3.2-uTime*.5+9.)),16.); alb*=.7+.35*a; add=vCol*cau*.55; metal=.62; gloss=1.; emis=0.;
  } else if(pat==27){ // light turning slowly inwards
    vec2 q=vMat.xy; float d=length(q),a=atan(q.y,q.x)+log(d+.06)*1.7; metal=emis=gloss=0.;
    float arms=.5+.5*sin(a*3.+uTime*1.1),wisp=noise(vec2(cos(a+uTime*.3),sin(a+uTime*.3))*(2.+d*3.)+40.),heart=1.-smoothstep(0.,.55,d);
    add=vCol*(.22+.75*arms*arms*smoothstep(.02,.4,d)+.55*smoothstep(.5,.85,wisp))+vCol*vCol*heart*1.6+vec3(.5,.8,1.)*smoothstep(.86,1.,d)*.9; alb*=.1;
  } else if(pat>=30){ // monster skins. w weighs the three views of the noise, far fades detail too small for the screen
    vec3 w=vLN*vLN; w/=w.x+w.y+w.z+1e-4; float px=length(fwidth(vL)),far=smoothstep(.03,.008,px),cv=bend(N),n=skin(vL*4.,w),a=atan(vL.x,vL.z);
    float h=0.;
    if(pat==30){ // damp skin: mottled, with pores and warts
      float s=skin(vL*13.,w),t=skin(vL*34.,w),k=smoothstep(.62,.8,s);
      alb*=.8+.42*n; alb=mix(alb,alb*vec3(1.25,.86,.8),smoothstep(.55,.8,skin(vL*2.3+7.,w))*.5); alb*=1.-.22*smoothstep(.5,.36,t)*far; alb*=1.+k*.28;
      h=k*.012+(t*.006+s*.008)*far; gloss=max(gloss,.4+.2*n);
    } else if(pat==31){ // fur, combed downwards in tufts
      float u=comb(9.,vL.y*4.,w),t=comb(27.,vL.y*6.+u*2.,w),z=comb(66.,vL.y*11.+u*3.,w);
      alb*=.55+.55*u+.42*t+.25*(z-.5)*far; h=u*.02+t*.016+z*.007*far; float f=1.-max(dot(N,uView),0.); add=alb*(uAmbHi*.6+uSunCol*.12)*f*f*f;
    } else if(pat==32){ // overlapping scales and chitin
      vec2 u=w.y>.6?vL.xz*vec2(9.,10.):vec2((w.x>w.z?vL.z:vL.x)*9.,vL.y*10.); float row=floor(u.y); u.x+=mod(row,2.)*.5; vec2 f=fract(u)-vec2(.5,0.); float k=length(f*vec2(1.,.8)),r=hash(vec2(floor(u.x),row));
      float m=smoothstep(.78,.2,k)*smoothstep(0.,.14,f.y); alb*=.5+.62*m+.18*r; alb=mix(alb,alb*vec3(.8,1.05,1.3),r*.35); h=m*.016+n*.01; gloss=max(gloss,.55);
    } else if(pat==33){ // twisted roots
      float q=atan(vL.z,vL.x),u=noise(vec2(q*3.+vL.y*2.5,vL.y*2.)),t=noise(vec2(q*9.+vL.y*5.,vL.y*3.+5.)),z=noise(vec2(q*22.+vL.y*7.,vL.y*6.));
      float g=smoothstep(.0,.09,abs(u-.5)); alb*=.5+.5*u+.4*t+.15*z*far; alb*=.62+.38*g; h=u*.03+t*.018+z*.006*far; alb=mix(alb,uMoss*.9,smoothstep(.55,.75,n+N.y*.18)*.45);
    } else if(pat==34){ // cooled rock, molten where the creases are deep
      float t=skin(vL*13.,w),z=skin(vL*31.,w),v=abs(skin(vL*2.6+7.,w)-.5); alb*=.62+.5*n+.25*t; alb*=1.+.4*max(cv,0.)+.2*smoothstep(.6,.75,z)*far;
      float vein=1.-smoothstep(.0,.045,v); float k=clamp(smoothstep(.3,.85,emis+(n-.5)*.35)+vein*.6*smoothstep(.3,.42,t),0.,1.),pulse=.8+.3*sin(uTime*2.6+vL.y*3.);
      h=n*.03+t*.02+z*.007*far; alb*=1.-k*.85; add=mix(uGlow*vec3(.55,.35,.2),uGlow*vec3(1.,1.5,2.),k*k)*k*pulse+uGlow*vec3(.3,.12,.05)*smoothstep(.13,.02,v)*.25; emis=0.;
    } else if(pat==35){ // forged iron: hammered, scratched, worn bright along the edges
      float t=skin(vL*17.,w),z=noise(vec2(vL.x*9.+vL.z*7.,(vL.y+vL.x*.4)*90.)),d=skin(vL*7.+3.,w); alb*=.7+.34*n+.16*t; alb=mix(alb,vec3(.24,.11,.05)*(.7+.7*t),smoothstep(.58,.72,n)*smoothstep(.35,.6,t)*.55*max(0.,1.-cv*2.));
      alb*=1.+.9*max(cv,0.)-.35*max(-cv,0.); alb*=1.+.35*smoothstep(.78,.86,z)*far; h=d*.018+t*.004*far; gloss=.62;
    } else if(pat==36){ // skin of the abyss, stars deep inside
      float q=0.,st=stars(.985,q)*(.5+.5*sin(uTime*3.+q*4000.)),t=skin(vL*15.,w); alb*=.62+.5*n+.2*t; h=n*.02+t*.01*far; N=raise(N,h); h=0.; float r=1.-max(dot(N,uView),0.); add=uGlow*(st*1.1+pow(r,3.)*.38); gloss=max(gloss,.45);
    } else if(pat==37){ // burial cloth, fraying away into nothing
      float y=vMat.y; if(y>0.&&noise(vec2(a*5.,vL.y*3.))*.75+.17<y-.35) discard;
      float u=comb(7.,vL.y*1.6,w),t=comb(19.,vL.y*2.2+3.,w),z=comb(50.,vL.y*30.,w); alb*=.5+.62*u+.3*t; alb*=.95+.1*z*far; h=u*.03+t*.009; add=uGlow*y*y*.4*metal; metal=gloss=emis=0.;
    } else if(pat==38){ // toadstool cap: pale warts, darker towards the rim
      vec2 u=vL.xz*(5.6/max(.3,uDot)); float s=0.,ring=0.,e=length(fwidth(u))*.75+1e-4; vec2 i0=floor(u),f0=fract(u); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); float H=hash(i0+g+3.); if(H<.25) continue; vec2 q=g+.5+(hash2(i0+g)-.5)*.6-f0; float R=.12+.26*H,d=length(q)+(noise(u*4.)-.5)*.1; s=max(s,smoothstep(R+e,R-e,d)); ring=max(ring,smoothstep(R+.1+e,R+.02-e,d)); }
      alb*=.72+.5*n; float st=noise(vec2(a*14.,length(vL.xz)*3.)); alb*=.88+.24*st; if(vLN.y>.08){ alb=mix(alb,alb*.5,ring*(1.-s)); alb=mix(alb,vec3(.82,.77,.6)*(.8+.4*skin(vL*22.,w)),s); add=uGlow*s*emis*.6; h=s*.022+st*.006; } gloss=.4*(1.-s); emis=0.;
    } else if(pat==39){ // thin wing, lit from behind, with veins
      float v=abs(noise(vL.xz*5.+3.)-.5),t=abs(noise(vL.xz*12.+8.)-.5),g=1.-smoothstep(.01,.05,v)*(.6+.4*smoothstep(.0,.08,t)); alb*=(.75+.4*noise(vL.xz*9.))*(1.-.5*g); float k=max(0.,dot(-N,uSunDir)); add=alb*(uSunCol*k*.45+uGlow*.10)*(1.-g*.7); gloss=.3;
    } else if(pat==40){ // ice: clear on top, white cracks and blue depth inside
      vec3 V=normalize(uView),q=vL-V*.09; float c1=abs(skin(vL*3.1+2.,w)-.5),c2=abs(skin(q*4.3+6.,w)-.5),t=skin(vL*17.,w),f=1.-max(dot(N,uView),0.);
      float k=(1.-smoothstep(.0,.028,c1))+.45*(1.-smoothstep(.0,.06,c2)); alb=mix(alb*vec3(.42,.68,.95),alb*1.15,n*.6+.25*max(cv,0.)); alb+=k*vec3(.34,.42,.46); h=n*.018+t*.003*far;
      add=uGlow*(.10+.5*f*f*f)+vec3(.05,.13,.2)*(1.-f)*n; gloss=.95;
    } else if(pat==41){ // snow and frozen fur, glittering
      float t=skin(vL*11.,w),z=skin(vL*47.,w); alb*=.82+.2*n+.12*t; h=n*.03+t*.02+z*.004*far; add=vec3(.7,.85,1.)*smoothstep(.8,.92,z)*(.4+.6*sin(uTime*2.+z*400.+vP.x*9.))*far*.6; alb*=1.-.3*max(-cv,0.);
    } else if(pat==42){ // linen wraps, wound around and stained
      float q=vL.y*13.+sin(a+floor(vL.y*3.)*2.)*.3+noise(vec2(a*1.5,vL.y*2.))*.5,f=fract(q),id=floor(q),r=hash(vec2(id,3.)),e=fwidth(q),st=noise(vec2(a*9.,q*3.)); float lap=smoothstep(.0,.16+e,f)*smoothstep(1.,.93-e,f);
      alb*=(.6+.45*r)*(.35+.65*lap)*(.85+.3*st); alb=mix(alb,alb*vec3(.62,.5,.36),smoothstep(.5,.72,n)); h=lap*.018+f*.012+st*.004*far;
    } else if(pat==43){ // wrought gold, engraved with rows of signs
      vec2 u=vec2(a*3.2,vL.y*8.); vec2 id=floor(u),f=fract(u)-.5; float r=hash(id),z=skin(vL*21.,w); float g=r<.35?abs(length(f)-.24):r<.7?max(abs(abs(f.x)-.18),abs(f.y)-.3):min(abs(f.y-.12),abs(f.x+f.y*.6)); g=max(g,length(max(abs(f)-.36,0.))*4.); float e=length(fwidth(u)),k=(1.-smoothstep(.03,.06+e,g))*far*smoothstep(.55,.35,abs(vLN.y));
      alb*=.78+.35*n+.8*max(cv,0.)-.4*max(-cv,0.); alb*=1.-.55*k; alb*=.94+.14*z; h=n*.006; gloss=.8;
    } else if(pat==44){ // feathers in rows
      float y=smoothstep(.45,.65,abs(vLN.y)); vec2 u=vec2(a*3.4+vL.x*2.,vL.y*8.-abs(vL.x)*3.+vL.z*4.); float row=floor(u.y); u.x+=mod(row,2.)*.5; vec2 f=fract(u)-vec2(.5,0.); float r=hash(vec2(floor(u.x),row)),m=smoothstep(.62,.28,length(f*vec2(1.25,.62))),b=.5+.5*sin((abs(f.x)*3.+f.y)*38.);
      m=mix(m,.75,y); b=mix(b,.5,y); r=mix(r,.5,y); alb*=.45+.6*m+.2*r; alb*=1.+y*.5*(noise(vec2(vL.x*34.,vL.z*5.))-.5); alb*=1.-.35*smoothstep(.05,.0,abs(f.x))*m*(1.-y); alb*=1.+.12*(b-.5)*far; alb=mix(alb,alb*1.5,smoothstep(.35,.0,f.y)*m*.5*(1.-y)); h=m*.016+b*.002*far; gloss=.3;
    } else if(pat==45){ // body of lightning
      float z=abs(noise(vec2(a*2.+uTime*1.3,vL.y*3.-uTime*2.))-.5),y=abs(noise(vec2(a*4.-uTime*2.,vL.y*7.+floor(uTime*9.)))-.5),f=1.-max(dot(N,uView),0.); add=uGlow*((1.-smoothstep(.0,.07,z))*1.1+(1.-smoothstep(.0,.05,y))*.8+f*f*1.3+.12); alb*=.3+.4*n; gloss=.5;
    } else if(pat==46){ // carved stone, cracked and chipped
      float t=skin(vL*12.,w),z=skin(vL*37.,w),v=abs(skin(vL*3.3+4.,w)-.5),k=1.-smoothstep(.0,.022,v); alb*=.68+.4*n+.2*t; alb*=1.-.6*k; alb*=1.+.55*max(cv,0.)-.45*max(-cv,0.); alb*=1.-.2*smoothstep(.62,.7,z)*far; add=uGlow*k*emis; emis=0.; h=n*.012+t*.01+z*.004*far; gloss=.18;
    }
    alb*=1.+.16*cv; N=raise(N,h);
  }
  else if(pat==60){ // ice you can almost see through: pale seams, a bright rim and light in the root
    float n=noise(vL.xy*9.+vL.z*7.),r=1.-max(dot(N,uView),0.); alb*=.62+.5*n; alb=mix(alb,vec3(.92,.98,1.),smoothstep(.07,.0,abs(noise(vL.xy*5.-vL.z*6.+3.)-.5))*.6); add=vCol*(emis*(.7+.6*n)+pow(r,1.6)*.75); emis=0.; gloss=1.;
  }
  vec3 c=shade(alb,N,vP,metal,gloss,0.,ao)+add+((pat==6||pat==17||pat==14||pat==24||pat==25||pat==27)?vec3(0):vCol*emis);
  float turn=1.-max(dot(N,uView),0.); c+=uRim*pow(turn,2.4);
  c*=1.-uInk*smoothstep(.45,.95,turn)*clamp(1.-N.y*1.3,0.,1.); // drawn in ink where the shape turns away, but not along the top
  c=statusFx(c,vP,N,uFx);
  c=mix(c,uFlashCol*(.16+.9*clamp(dot(c,vec3(.3,.55,.15))*1.5,0.,1.)),uFlash);
  put(fogged(c,vP)*win,N,uEdge*(uFx.w>0.?.0:1.)); if(uFx.w>0.){ oCol.a=1.-uFx.w; oNrm=vec4(0); }
}`;

export const depthFrag = /* glsl */ `precision highp float; out vec4 o; void main(){ o=vec4(1.); }`;

export const leafVert = /* glsl */ `
attribute vec4 iPos; attribute vec4 iNrm; attribute vec3 iCol;
#ifdef WINDOW
${LIGHT}
varying vec3 vBase,vSun; varying vec4 vFog;
#else
uniform float uTime;
#endif
uniform vec3 uBR,uBU;
varying vec3 vP,vN,vCol; varying vec2 vUv; varying float vH;
void main(){
  #ifdef WINDOW
  if(uLite>.5&&fract(iNrm.w*13.7)<.4){ gl_Position=vec4(2.,2.,2.,1.); return; } // fewer leaves, a little larger
  #endif
  float r=iNrm.w*6.283; float c=cos(r),s=sin(r);
  vec2 q=mat2(c,s,-s,c)*position.xy*iPos.w;
  #ifdef WINDOW
  q*=1.+.22*uLite;
  #endif
  vec3 ctr=iPos.xyz;
  float g=sin(uTime*.9+ctr.x*.35+ctr.z*.2)*.5+.5;
  ctr.x+=sin(uTime*2.3+ctr.y*2.+ctr.z)*.05*(1.+g)+g*.12; ctr.y+=cos(uTime*2.+ctr.x*1.5)*.04;
  #ifdef WINDOW
  // Leaves between the camera and the hero fold up, the nearest first
  if(uClipY<-50.){ vec4 h=projectionMatrix*viewMatrix*vec4(ctr,1.); if(h.z*.5+.5<uHeroPx.z){ float d=length(((h.xy*.5+.5)*uRes-uHeroPx.xy)/uPPM-vec2(0,.4)); q*=smoothstep(1.2,2.,d-fract(iNrm.w*7.)*1.1); } }
  #endif
  vP=ctr+uBR*q.x+uBU*q.y; vN=iNrm.xyz; vCol=iCol; vUv=uv; vH=iNrm.w;
  #ifdef WINDOW
  // A leaf is flat and faces one way, so everything but its shadow is found once per corner
  vec3 N=normalize(vN); float back=max(0.,dot(N,uSunDir)*.5+.5);
  matt(N,vP,.22+back*.35,.45+.55*max(0.,N.y*.5+.5),vBase,vSun);
  vFog.rgb=fogged(vec3(0),vP); vFog.a=fogged(vec3(1),vP).r-vFog.r;
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;

export const leafFrag = /* glsl */ `
${COMMON}${FRAG_OUT}
in vec3 vP,vN,vCol,vBase,vSun; in vec4 vFog; in vec2 vUv; in float vH; uniform sampler2D uLeaf;
void main(){
  if(vP.y<uClipY) discard;
  vec4 t=texture(uLeaf,vUv); float a=clamp((t.a-.5)/max(fwidth(t.a),.001)+.5,0.,1.); if(a<LEAF_MIN) discard;
  vec3 N=normalize(vN);
  vec3 alb=vCol*(.58+.68*band(t.r*.65+vH*.45,5.));
  vec3 c=alb*(vBase+vSun*shadowAt(vP+N*.05));
  put(c*vFog.a+vFog.rgb,N,0.); oCol.a=a;
}`;
export const leafDepthFrag = /* glsl */ `precision highp float; in vec2 vUv; uniform sampler2D uLeaf; out vec4 o; void main(){ if(texture(uLeaf,vUv).a<.5) discard; o=vec4(1.); }`;

export const grassVert = /* glsl */ `
attribute vec4 iPos; attribute vec4 iDat; // xyz+height ; yaw, cut, seed, kind
${LIGHT}${GRASSCOL}
uniform vec4 uPush[${MAX_PUSH}];
varying vec3 vP,vA,vLit; varying vec4 vFog; varying float vT,vS,vK;
void main(){
  if(uLite>.5&&iDat.z<.5&&iDat.w<.5){ gl_Position=vec4(2.,2.,2.,1.); return; } // every other tuft
  float c=cos(iDat.x),s=sin(iDat.x); vec3 p=position; float t=p.y;
  float h=iPos.w*iDat.y; p.xz=mat2(c,s,-s,c)*p.xz*(.6+iPos.w); p.y*=h;
  vec3 b=iPos.xyz; float gust=smoothstep(.2,1.,sin(b.x*.35+b.z*.22-uTime*1.5)*.5+.5);
  vec2 off=vec2(.10+.32*gust,.05*sin(uTime*4.+b.x*3.+b.z*2.))*(1.+.4*sin(uTime*5.+iDat.z*20.));
  float sq=1.;
  for(int i=0;i<${MAX_PUSH};i++){ vec2 d=b.xz-uPush[i].xz; float r=uPush[i].w; float l=length(d);
    float f=max(0.,1.-l/r); f*=step(uPush[i].y,b.y+.9); off+=d/(l+.05)*f*1.5; sq-=f*.55; }
  p.xz+=off*t*t*h; p.y*=max(.25,sq);
  vP=b+p; vT=t; vS=iDat.z; vK=iDat.w;
  vec3 g=b+vec3(0,.12,0),sun; matt(vec3(0,1,0),g,t*.75,.75+.25*t,vLit,sun); vLit+=sun*shadowAt(g+vec3(0,.05,0));
  vA=grassCol(b.xz)*(.62+.35*vS); vFog.rgb=fogged(vec3(0),vP); vFog.a=fogged(vec3(1),vP).r-vFog.r;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;
export const grassFrag = /* glsl */ `
precision highp float; ${FRAG_OUT}
in vec3 vP,vA,vLit; in vec4 vFog; in float vT,vS,vK; uniform vec3 uFlowA,uFlowB,uFlowC; uniform float uFlowE;
void main(){
  vec3 a=vA*(.7+1.1*vT); a=mix(a,a*vec3(1.35,1.15,.7),vT*vS);
  vec3 e=vec3(0);
  if(vK>.5&&vT>.70){ a=vK<1.5?uFlowA:vK<2.5?uFlowB:uFlowC; e=a*uFlowE; }
  put((a*vLit+e)*vFog.a+vFog.rgb,vec3(0,1,0),0.);
}`;

export const groundVert = /* glsl */ `
varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;

const VORONOI = /* glsl */ `
/** Irregular slabs: x = distance to the seam, yz = per-slab random, dir = towards the slab centre. */
vec3 slabs(vec2 p,out vec2 dir){ vec2 n=floor(p),f=fract(p); float a=8.,b=8.; vec2 id=vec2(0); dir=vec2(0);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); vec2 o=hash2(n+g)*.72+.14; vec2 r=g+o-f; float d=max(abs(r.x)*.9+abs(r.y)*.35,abs(r.y)*.95+abs(r.x)*.25);
    if(d<a){b=a;a=d;id=n+g;dir=r;} else if(d<b) b=d; }
  return vec3(b-a,hash(id),hash(id+9.)); }
`;

export const groundFrag = /* glsl */ `
${COMMON}${GRASSCOL}${FRAG_OUT}${VORONOI}
#ifdef BAKE
in vec2 vQ; vec3 vP; const vec3 vN=vec3(0.,1.,0.);
#define uTime 0.
#else
in vec3 vP,vN;
#endif
uniform sampler2D uSplat,uRefl; uniform float uSplatSize,uWaterY,uSplatPx; uniform vec2 uSplatOff; uniform vec3 uDirtA,uDirtB,uStoneA,uStoneB,uGlow,uFallA,uFallB; uniform vec4 uTown[10];
/** Distance to the middle of the nearest street in the town. */
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
/** Distance to the kerb of the nearest street, negative on it, and the way it runs. */
vec3 streets(vec2 p,float d){
  vec3 s=vec3(abs(d-7.9)-1.35,vec2(-p.y,p.x)/max(d,.1)); float k;
  if(d<6.55) s=vec3(d-6.4,s.yz);
  k=seg(p,vec2(-6.,-6.),vec2(-12.,-12.))-2.; if(k<s.x) s=vec3(k,.7071,.7071);
  k=seg(p,vec2(-10.6,-7.6),vec2(-10.6,8.))-1.15; if(k<s.x) s=vec3(k,0.,1.);
  k=seg(p,vec2(-7.6,-10.5),vec2(10.4,-10.5))-1.15; if(k<s.x) s=vec3(k,1.,0.);
  k=seg(p,vec2(7.6,.1),vec2(15.4,-7.7))-1.15; if(k<s.x) s=vec3(k,.7071,-.7071);
  k=seg(p,vec2(6.4,6.2),vec2(11.4,6.6))-1.1; if(k<s.x) s=vec3(k,1.,0.);
  return s;
}
void main(){
#ifdef BAKE
  vP=vec3(vQ.x,areaAt(vQ).x,vQ.y);
#endif
  vec2 p=vP.xz; vec3 N=normalize(vN); vec4 A=texture(uArea,p/uAreaSize+.5); float R=uFogR.w,d=max(0.,A.y+R); int kind=int(uKind.x+.5);
  float wob=(fbm(p*.45)-.5)*R*.55;
  float path=1.-smoothstep(R*.66,R*.88,d+wob); if(kind==5) path=1.-smoothstep(R*1.0,R*1.07,d+wob*.12); if(kind==3||kind==4||kind==10) path=1.;
  float way=1.-smoothstep(1.1,2.5,A.z+(noise(p*1.1+3.)-.5)*1.9); path=max(path,way);
  vec3 g=grassCol(p)*(.72+.5*band(noise(p*7.),3.)); g*=.88+.24*cut(.6,noise(p*29.));
  float dn=fbm(p*1.3+20.);
  vec3 dirt=mix(uDirtA,uDirtB,dn);
  dirt=mix(dirt,uMoss*.72,smoothstep(.5,.62,noise(p*.9+40.))*.75*uKind.z);
  dirt*=.85+.3*cut(.72,noise(p*11.)); dirt*=.92+.17*cut(.55,noise(p*37.));
  { vec2 c=floor(p*4.6),f=fract(p*4.6)-.5; float h=hash(c); if(h>.84){ vec2 o=(hash2(c+3.)-.5)*.5; float r=length((f-o)*vec2(1.,1.35)),q=.12+.1*hash(c+7.); if(r<q) dirt=mix(uStoneA,uStoneB,hash(c+1.))*(r<q*.72?1.05:.55); } }
  // town: lawns and sand interrupt the paving, streets get dressed setts
  float road=1.,sand=0.; vec3 way5=vec3(1);
  if(kind==5){
    float w=(noise(p*2.3)-.5)*.5+(noise(p*7.)-.5)*.18; way5=streets(p,d); road=way5.x;
    for(int i=0;i<10;i++){ vec4 q=uTown[i]; if(q.z<=0.) continue; float k=cut(length(p-q.xy)+w,q.z); if(q.w<1.5) path*=1.-k; else sand=max(sand,k); }
    path*=1.-sand; }
  vec3 alb=mix(g,dirt,smoothstep(kind==8?.05:.35,.6,path)),add=vec3(0);
  if(kind==8) alb=mix(mix(uDirtA*.92,uDirtB*.95,noise(p*.5+12.)),alb,max(path,smoothstep(.52,.6,noise(p*.23+90.)+noise(p*1.3)*.12)*.8));
  if(sand>0.) alb=mix(vec3(.30,.22,.13),vec3(.42,.32,.19),band(fbm(p*2.6),5.))*(.9+.2*cut(.6,noise(p*23.)));
  if(uMood.w>0.){ // fallen leaves, thickest under the trees
    vec2 q=p*3.4,c=floor(q); float h=hash(c+17.),lots=uMood.w*(.10+.34*smoothstep(-6.,1.5,A.y))*smoothstep(.3,.62,noise(p*.5+70.));
    if(h<lots){ vec2 o=(hash2(c+5.)-.5)*.5,f=fract(q)-.5-o; float t=h/lots*6.283; f=mat2(cos(t),sin(t),-sin(t),cos(t))*f;
      if(abs(f.x)*1.1+f.y*f.y*7.<.2) alb=mix(uFallA,uFallB,hash(c+2.))*(f.y>.0?1.:.72); }
  }
  float gloss=0.,wet=max(uKind.w*smoothstep(.45,.7,noise(p*.8+60.)),1.-smoothstep(uWaterY+.0,uWaterY+.12,vP.y));
  if(kind==3) wet=0.;
  // Paving: ruin slabs, grave slabs, basalt, void tiles or town cobbles
  float sc=kind==5?1.85:kind==6?.55:kind==9?.8:kind==7?.72:kind==4?.62:kind==3?.78:kind==2?.8:.95; vec2 dir; vec3 v=slabs(p*sc+vec2(.3,.1),dir);
  if(kind==5&&d<6.95){ // the square: broad flags laid in rings round the fountain
    float ri=d*1.45,r=floor(ri),n=floor(6.2832*(r+.5)/1.45/1.05),u=(atan(p.y,p.x)/6.2832+.5)*n+hash(vec2(r,5.)); vec2 id=vec2(mod(floor(u),n),r),f=vec2(fract(u),fract(ri));
    f.x=fract(f.x+.0); vec2 e=min(f,1.-f)*vec2(1.15,.85); float c=min(e.x,e.y)-max(0.,.10-length(e))*.5; v=vec3(max(0.,c)*1.5+.01,hash(id),hash(id+9.)); vec2 o=p/max(d,.1); dir=o*(.5-f.y)+vec2(-o.y,o.x)*(.5-f.x); }
  if(kind==10){ // squares of dark and pale marble, laid along the walls
    vec2 u=vec2(p.x+p.y,p.x-p.y)*.36,id=floor(u),f=fract(u),e=min(f,1.-f); float ch=mod(id.x+id.y,2.); v=vec3(min(e.x,e.y)+.035+.10*cut(.12,hash(id+2.)),hash(id)*.3+.35,ch*.75+hash(id+9.)*.25); dir=(.5-f)*.5; }
  float calm=max(way,smoothstep(-3.,-9.,A.y)*.75);
  float keep=kind==5?path:kind==10?1.:kind==6?smoothstep(.56,.64,noise(p*.17+31.)*.7+noise(p*.6+4.)*.3+A.w*.28-way*.2):kind==3||kind==4?smoothstep(.30,.42,noise(p*.13+31.)*.75+noise(p*.5+4.)*.25+(v.y-.5)*.16+A.w*.12):kind==2?smoothstep(.55,.75,noise(p*.4+8.)+(v.y-.5)*.5):kind==1?smoothstep(.72,.8,noise(p*.35+8.)+(v.y-.5)*.3)*path:smoothstep(.0,.35,1.02-d/(R*.72)+(v.y-.5)*.9+(noise(p*.7)-.5)*.7-(1.-A.w)*(1.3-way*.55));
  float seam=kind==5?.025+.03*noise(p*6.):.07+.05*noise(p*6.);
  if(keep>.2&&v.x>seam){
    float n=noise(p*5.+v.y*30.),n2=noise(p*17.+v.z*9.); vec3 st=mix(uStoneA,uStoneB,v.z)*(.78+.35*band(n,4.))*(.92+.17*cut(.58,n2));
    st*=1.-.42*cut(abs(noise(p*2.4+v.y*50.)-.5),.018)*cut(.45,v.z);
    if(kind!=3&&kind!=4&&kind!=10) st=mix(st,uMoss*(.8+.35*cut(.5,noise(p*19.))),smoothstep(.55,.7,noise(p*1.4+11.)+.1*n)*(kind==5?.30*smoothstep(-.4,1.6,road):1.));
    float bev=smoothstep(seam,seam+.13,v.x); alb=st*(.7+.3*bev);
    N=normalize(N+vec3(v.y-.5,0.,v.z-.5)*.2-vec3(dir.x,0.,dir.y)*(1.-bev)*.9); gloss=kind==4?.35:kind==10?.6:kind==6?.7:kind==7?.45:.12;
    if(kind==6){ float k=abs(noise(p*1.1+v.y*9.)-.5); st=mix(uStoneA,uStoneB,band(fbm(p*.9+v.y*3.),6.)); st=mix(st,vec3(.8,.92,1.),cut(k,.012)*.5); st=mix(st,uMoss,smoothstep(.56,.7,noise(p*.8+5.)+noise(p*5.)*.12)); alb=st*(.8+.2*bev); }
    if(kind==10){ float vn=abs(noise(p*1.2+fbm(p*1.6)*2.5+v.y*40.)-.5); alb*=1.+.7*smoothstep(.03,.0,vn)*(v.z>.5?-.35:1.); }
    if(kind==5){ // quiet stones: broad patches of tone, worn pale where people walk, one ring of light stone
      st=mix(uStoneA,uStoneB,.25+.5*v.z)*(.9+.2*n)*(.93+.12*cut(.6,n2)); float broad=fbm(p*.23+4.),worn=smoothstep(1.2,-.9,road+(broad-.5)*1.6);
      st*=.72+.42*broad+.26*worn; st=mix(st,st*vec3(1.16,1.05,.9),worn*.6); st=mix(st,uMoss*(.7+.4*n2),smoothstep(.56,.76,noise(p*.8+11.)+.12*n)*.5*(1.-worn));
      if(d<6.95&&d>5.35&&d<6.25) st=mix(st,uStoneB*(1.25+.3*v.y),.7);
      alb=st*(.78+.22*bev); }
    if(kind==0||kind==4||kind==5||kind==9||kind==10){ float rr=kind==5?9.:abs(d-R*.36); float rune=smoothstep(.45,.0,rr); rune=cut(.5,rune)*cut(.6,noise(p*8.+v.y*9.))*cut(.2,v.x); alb=mix(alb,uStoneA*.45,rune*.6); if(kind==4||kind>=9) add+=uGlow*rune*(.7+.5*sin(uTime*1.7+d)); }
  } else if(keep>.2){
    alb*=.52; if(kind==5) alb=mix(uStoneA*.42,uMoss*.6,smoothstep(.45,.6,noise(p*1.1+11.)));
    if(kind==3){ float h=smoothstep(.50,.72,noise(p*.33+vec2(uTime*.03,0.))+.12*sin(uTime*.7+p.x*.4)); add+=uGlow*h*(1.-v.x/seam*.8)*.62*(1.-calm*.93)*smoothstep(.42,.6,noise(p*.16+12.)+smoothstep(-5.,0.,A.y)*.25); }
    if(kind==10) { alb=uStoneB*vec3(2.2,1.5,.6)*(.6+.6*noise(p*9.)); gloss=.9; }
    if(kind==4){ float w=pow(.5+.5*sin(d*.7-uTime*1.1),8.)*.55+.05; add+=uGlow*w*cut(v.x,seam*.55); }
  }
  if(kind==3){ float h=smoothstep(uWaterY+.10,uWaterY-.02,vP.y+.05*(noise(p*5.)-.5)); add+=uGlow*h*(.4+.6*cut(.5,noise(p*6.)))*.32; alb*=1.-h*.5; }
  if(kind==8){ // wind ripples run across the dunes
    float bare=1.-smoothstep(.1,.3,keep)*cut(seam,v.x),w=p.x*2.1+p.y*3.3+fbm(p*.5)*7.; float c=cos(w*1.6); N=normalize(N+vec3(.32,0.,.5)*c*.38*bare); alb*=1.+.10*sin(w*1.6)*bare; }
  if(kind==6){ alb*=1.+.06*sin(p.x*1.3+p.y*2.2+fbm(p*.6)*6.); add+=vec3(.7,.85,1.)*cut(.988,hash(floor(p*22.)))*(.5+.5*sin(uTime*2.+hash(floor(p*22.)+4.)*50.))*.5; }
  if(kind==7){ float ca=pow(1.-abs(noise(p*1.5+uTime*.32)-noise(p*1.4-uTime*.28+9.)),13.); add+=uSunCol*vec3(.05,.13,.13)*ca; }
  if(kind==10){ // a runner of red cloth along every road, worn through in places
    float w=A.z,out_=smoothstep(17.,18.,length(p)),worn=noise(p*1.4+5.)*.7+noise(p*6.)*.3; float on=cut(w+(noise(p*7.)-.5)*.10,1.36)*out_*cut(worn,.68);
    float hem=cut(abs(w-1.16),.045)+cut(abs(w-1.0),.018); vec2 q=vec2(p.x+p.y,p.x-p.y)*.9; float dia=cut(abs(abs(fract(q.x)-.5)+abs(fract(q.y)-.5)-.34),.03);
    vec3 cl=vec3(.115,.012,.022)*(.8+.4*noise(p*vec2(46.,9.)))*(1.+.12*sin(p.x*60.)*sin(p.y*60.)); cl=mix(cl,cl*1.7+vec3(.02,.008,0.),dia*cut(w,.95)); cl=mix(cl,vec3(.34,.21,.07),min(1.,hem));
    alb=mix(alb,cl,on); gloss*=1.-on; N=normalize(mix(N,vec3(0.,1.,0.)+vec3(noise(p*2.)-.5,0.,noise(p*2.+7.)-.5)*.5,on)); add*=1.-on; }
  if(kind==3||kind==4) alb*=.62+.6*smoothstep(.25,.75,noise(p*.11+50.)*.7+noise(p*.37)*.3);
  alb*=mix(1.,.5,wet); gloss=max(gloss,wet*.75);
#ifdef BAKE
  oCol=vec4(sqrt(clamp(alb,0.,1.)),gloss); oNrm=vec4(N.xz*.5+.5,wet,dot(add,uGlow)/max(dot(uGlow,uGlow),1e-4)*.67); return;
#endif
  float ao=.72+.28*smoothstep(uWaterY-.3,.1,vP.y);
  vec3 goo=vec3(0); float th=0.;
  vec2 su=(p-uSplatOff)/uSplatSize+.5; float e=uSplatPx*1.5;
  if(su.x>0.&&su.y>0.&&su.x<1.&&su.y<1.){
    vec4 s=texture(uSplat,su); th=s.a;
    if(th>.32){
      float gx=texture(uSplat,su+vec2(e,0)).a-texture(uSplat,su-vec2(e,0)).a;
      float gy=texture(uSplat,su+vec2(0,e)).a-texture(uSplat,su-vec2(0,e)).a;
      N=normalize(vec3(-gx*1.6,1.,-gy*1.6)); goo=s.rgb/max(s.a,.01);
      alb=goo*mix(.22,.46,smoothstep(.32,.9,th)); gloss=1.; wet=1.;
      if(th<.42) alb*=.55;
    }
  }
  if(kind==5&&th<.32&&vP.y>uWaterY+.12) gloss=.03; // its own shine follows below
  vec3 c=shade(alb,N,vP,0.,gloss,0.,ao)+add;
  if(kind==5&&keep>.2&&th<.32){ // lamps shine in the damp stones
    float damp=.25+.75*smoothstep(.42,.68,noise(p*.55+60.)*.7+noise(p*2.1)*.3); vec3 M=normalize(vec3(N.x*.28,N.y,N.z*.28)),g5=vec3(0);
    for(int i=0;i<LAMPS;i++){ vec4 lp; vec3 lc; float id; if(!lamp(i,p,lp,lc,id)) break; vec3 l=lp.xyz-vP; float a=max(0.,1.-dot(l,l)/(lp.w*lp.w*${LAMP_REACH * LAMP_REACH})); if(a<=0.) continue; float m=dot(M,normalize(normalize(l)+uView)); if(m<.82) continue; a*=seenOpen*past(id,seenLamps); g5+=lc*a*pow(m,42.); }
    c+=min(g5,vec3(1.6))*damp*.42*step(seam,v.x); }
  if(th>.32) c+=goo*goo*.045;
  if(wet>.05){
    vec2 uv=gl_FragCoord.xy/uRes+N.xz*.05; vec4 r=texture(uRefl,uv);
    vec3 sky=envCol(reflect(-uView,N)); vec3 rc=sky*(1.-r.a)+r.rgb;
    c+=min(rc,vec3(2.))*(th>.32?.20:.16)*wet;
  }
  put(fogged(c,vP),N,th>.32?.0:.35);
}`;

/** Paints a square of the ground, seen from above, into the store that groundLiteFrag reads. See floor.ts. */
export const bakeVert = /* glsl */ `uniform vec4 uTile; out vec2 vQ; void main(){ vQ=uTile.xy+(position.xy*.5+.5)*uTile.z; gl_Position=vec4(position.xy,0.,1.); }`;

/** The ground at the lowest quality: colour, relief and glow come ready from the store, only light and stains are found here. */
export const groundLiteFrag = /* glsl */ `
${COMMON}${GRASSCOL}${FRAG_OUT}
in vec3 vP,vN; uniform sampler2D uSplat,uTileA,uTileB; uniform float uSplatSize,uWaterY; uniform vec2 uSplatOff; uniform vec3 uGlow; uniform vec3 uTiles; // middle, side
void main(){
  vec2 p=vP.xz,m=abs(p-uTiles.xy); vec4 a=textureLod(uTileA,p/uTiles.z,0.),b=textureLod(uTileB,p/uTiles.z,0.);
  if(max(m.x,m.y)>uTiles.z*.5-.1){ a=vec4(sqrt(grassCol(p)*.9),0.); b=vec4(.5,.5,0.,0.); }
  vec2 n=b.xy*2.-1.; vec3 N=normalize(vec3(vN.x+n.x,vN.y*sqrt(max(.05,1.-dot(n,n))),vN.z+n.y)),alb=a.rgb*a.rgb,goo=vec3(0); float gloss=a.a,wet=b.z,th=0.;
  vec2 su=(p-uSplatOff)/uSplatSize+.5; if(su.x>0.&&su.y>0.&&su.x<1.&&su.y<1.){ vec4 s=textureLod(uSplat,su,0.); th=s.a; if(th>.32){ goo=s.rgb/max(s.a,.01); alb=goo*(th<.42?.12:.29); N=vec3(0,1,0); gloss=.8; wet=1.; } }
  vec3 c=shade(alb,N,vP,0.,abs(uKind.x-5.)<.5&&th<.32?.03:gloss,0.,.72+.28*smoothstep(uWaterY-.3,.1,vP.y))+uGlow*b.w*1.5;
  c+=goo*goo*.045+mix(uEnvLo,uEnvHi,.55)*.12*wet;
  put(fogged(c,vP),N,.35);
}`;

/** Round shade under whoever stands on the ground. Stands in for real shadows at the lowest quality. */
export const feetVert = /* glsl */ `uniform vec4 uFeet[${MAX_FEET}]; out vec2 vUv;
void main(){ vec4 f=uFeet[gl_InstanceID]; vUv=position.xy; gl_Position=f.w<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(f.x+position.x*f.w,f.y+.04,f.z+position.y*f.w,1.); }`;
export const feetFrag = /* glsl */ `precision highp float; in vec2 vUv; layout(location=0) out vec4 oCol; layout(location=1) out vec4 oNrm;
void main(){ float e=1.-dot(vUv,vUv); if(e<=0.) discard; oCol=vec4(vec3(1.-.62*smoothstep(0.,.85,e)),1.); oNrm=vec4(1.); }`;

export const waterFrag = /* glsl */ `
${COMMON}${FRAG_OUT}${VORONOI}
in vec3 vP; uniform sampler2D uRefl; uniform float uWaterY; uniform vec3 uSkyLo,uSkyHi,uWaterA,uWaterB,uGlow;
void main(){
  vec2 p=vP.xz; float dep=uWaterY-areaAt(p).x;
  if(dep<.004) discard;
  float t=uTime; int kind=int(uKind.y+.5);
  if(kind==1){ // lava: drifting crust over a bright melt
    vec2 q=p*1.15+vec2(fbm(p*.6+t*.05),fbm(p*.6+9.-t*.04))*1.6+vec2(t*.10,t*.05); vec2 dir; vec3 v=slabs(q,dir);
    float heat=smoothstep(.34,.0,v.x+(noise(q*5.)-.5)*.12); heat=max(heat,cut(dep,.03)*.8); heat=max(heat,smoothstep(.66,.8,noise(p*.5+t*.07)));
    heat=heat; vec3 crust=vec3(.05,.018,.012)*(.6+v.y); vec3 melt=mix(uGlow*vec3(1.,.55,.4),uGlow*vec3(1.15,1.5,2.),heat*heat);
    vec3 c=mix(crust+uGlow*.05,melt*.72,heat); oCol=vec4(fogged(c,vP),1.); oNrm=vec4(.5,1.,.5,1.); return;
  }
  if(kind==4){ // a sea of clouds far below
    vec2 q=p*.075+vec2(t*.012,t*.007); float a=fbm(q*2.+fbm(q*3.-t*.01)*1.3),b=fbm(q*2.+vec2(.09,.05)+fbm(q*3.-t*.01)*1.3); float lit=clamp(.5+(a-b)*4.5,0.,1.);
    vec3 c=mix(uWaterB,uWaterA,smoothstep(.25,.75,a))*(uAmbHi*1.6+uSunCol*(.12+.5*lit)); c+=uGlow*pow(max(0.,sin(t*1.7+floor(t*.31)*4.)*sin(t*7.3)),12.)*smoothstep(.45,.7,noise(p*.05+floor(t*.31)*7.));
    oCol=vec4(mix(c,uFog*1.4,smoothstep(8.,34.,areaAt(p).y)*.55),1.); oNrm=vec4(.5,1.,.5,0.); return;
  }
  if(kind==5){ // frozen over
    vec3 rf=texture(uRefl,gl_FragCoord.xy/uRes).rgb; float k=min(abs(noise(p*.9)-.5),abs(noise(p*1.7+20.)-.5)*1.6); float sh=shadowAt(vec3(p.x,uWaterY,p.y));
    vec3 c=mix(uWaterA,uWaterB,smoothstep(.0,.05,dep)*(.55+.6*fbm(p*1.1)))*.62; c+=vec3(.45,.6,.66)*cut(k,.014); c+=vec3(.25,.33,.36)*smoothstep(.09,.0,k)*.35; float sn=smoothstep(.62,.8,noise(p*.7+3.)+noise(p*4.)*.14); c=mix(c,uMoss*.6,sn*.8);
    c*=uAmbHi*1.5+uSunCol*sh*.55; c+=min(rf,vec3(1.))*.3*(1.-sn);
    oCol=vec4(fogged(c,vP),1.); oNrm=vec4(.5,1.,.5,1.); return;
  }
  vec2 n=vec2(0); float crest=0.;
  n+=vec2(noise(p*3.+t*vec2(.5,.3))-.5,noise(p*3.+40.-t*vec2(.3,.45))-.5)*.10*smoothstep(0.,.25,dep);
  for(int i=0;i<${MAX_RIPPLES};i++){ vec4 r=uRip[i]; if(r.w<=0.) break; vec2 d=p-r.xy; float l=length(d)+.001;
    float rad=r.z*1.7; float x=(l-rad)*9.; float a=exp(-x*x*.22)*r.w*exp(-r.z*1.6); float w=sin(x*2.2)*a;
    n+=d/l*w*.55; crest=max(crest,a*cut(.45,cos(x*1.6))*cut(abs(x),1.6)); }
  vec3 N=normalize(vec3(-n.x,1.,-n.y));
  vec2 uv=gl_FragCoord.xy/uRes+vec2(n.x-n.y,n.x+n.y)*.09;
  vec4 r=texture(uRefl,uv);
  float cl=fbm(p*.5+t*.05);
  vec3 sky=mix(uSkyLo,uSkyHi,smoothstep(.50,.74,cl));
  vec3 rc=sky*(1.-r.a)+min(r.rgb,vec3(4.));
  float sh=shadowAt(vec3(p.x,uWaterY,p.y));
  vec3 deep=mix(uWaterA,uWaterB,smoothstep(0.,.45,dep));
  deep*=uAmbHi*2.2+uSunCol*sh*.45;
  float caus=pow(1.-abs(noise(p*3.4+t*.55)-noise(p*3.1-t*.5+9.)),14.); deep+=uSunCol*caus*sh*.05;
  float f=mix(.42,.78,pow(1.-max(dot(N,uView),0.),1.5)); if(kind==2) f*=.62;
  vec3 c=mix(deep,rc,f);
  if(kind==2){ float sc=smoothstep(.55,.62,noise(p*1.1+vec2(t*.03,0.))+noise(p*6.)*.12); c=mix(c,uMoss*(.45+.3*noise(p*21.))*(uAmbHi*2.+uSunCol*sh*.5),sc*.8); }
  if(kind==3){ float sw=fbm(p*.7+vec2(sin(t*.1),t*.08)); c=mix(vec3(.004,.002,.01),uGlow*.35,pow(sw,3.)); c+=uGlow*cut(.992,hash(floor(p*9.)))*(.5+.5*sin(t*2.+hash(floor(p*9.))*50.)); c+=r.rgb*.25; }
  vec3 H=normalize(uSunDir+uView); float sp=pow(max(dot(normalize(N+vec3(noise(p*9.+t)-.5,0.,noise(p*9.-t+5.)-.5)*.75),H),0.),42.);
  c+=uSunCol*smoothstep(.45,.7,sp)*sh*(kind==3?0.:1.4);
  float foam=cut(dep,.022+.012*sin(t*1.6+noise(p*4.)*9.)); c=mix(c,vec3(.62,.78,.74)*(uAmbHi+uSunCol*sh*.35),foam*(kind==3?.1:.55));
  c+=vec3(.55,.75,.75)*crest*(.35+sh*.8)*(uAmbHi*2.);
  for(int i=0;i<LAMPS;i++){ vec4 lp; vec3 lc; float id; if(!lamp(i,p,lp,lc,id)) break; vec3 d=lp.xyz-vec3(p.x,uWaterY,p.y); float q=max(0.,1.-dot(d,d)/(lp.w*lp.w)); c+=lc*q*q*.10; }
  float a=smoothstep(0.,.05,dep)*.93; oCol=vec4(fogged(c,vP),max(a,.55)); oNrm=vec4(.5,1.,.5,1.);
}`;

export const slimeVert = /* glsl */ `
attribute float aCut;
uniform float uTime,uWob,uPhase; uniform vec2 uLean;
varying vec3 vP,vN,vL; varying float vCut;
${XFORM}
void main(){
  vec3 p=position; float y=clamp(p.y,0.,1.4);
  float w=sin(p.x*4.+uTime*7.+uPhase)*sin(p.y*5.-uTime*6.)*sin(p.z*4.+uTime*5.+uPhase);
  p+=normal*w*uWob*(1.-aCut); p.xz+=uLean*y*y;
  mat4 M=wm(); vec4 q=M*vec4(p,1.); vP=q.xyz; vN=wnrm(M,normal); vL=position; vCut=aCut;
  gl_Position=projectionMatrix*viewMatrix*q;
}`;
export const slimeFrag = /* glsl */ `
${COMMON}${FRAG_OUT}
in vec3 vP,vN,vL; in float vCut;
uniform vec3 uCol,uDeep,uCore,uRim; uniform float uFlash,uEyes,uAnger,uBlink,uPhase,uShield,uSort,uMouth; uniform mat4 uInv; uniform vec4 uFx;
void main(){
  if(vP.y<uClipY) discard;
  vec3 N=normalize(vN); float sh=shadowAt(vP+N*.06);
  float ndv=max(dot(N,uView),0.);
  vec3 rd=normalize((uInv*vec4(-uView,0.)).xyz);
  // light travelling through the gel gathers on the side facing away from the sun
  float thru=smoothstep(-.2,1.,dot(N,-uSunDir)*.65+.35*(1.-vL.y));
  float body=ndv*.9;
  vec3 c=mix(uCol*1.15,uDeep,body*.72);
  float k=smoothstep(-.3,.9,dot(N,uSunDir));
  vec4 lv,gi=bounceAt(vP,lv); vec3 lit=mix(uAmbLo,uAmbHi,N.y*.5+.5)*1.5*gi.a+gi.rgb+uSunCol*(k*.42+thru*.42)*(.25+.75*sh);
  for(int i=0;i<LAMPS;i++){ vec4 lp; vec3 lc; float id; if(!lamp(i,vP.xz,lp,lc,id)) break; vec3 d=lp.xyz-vP; float q=max(0.,1.-dot(d,d)/(lp.w*lp.w)); lit+=lc*q*q*(.55+.45*dot(N,normalize(d))); }
  c*=min(lit,vec3(3.4));
  if(vCut>.5){
    float r=length(vL-vec3(0.,.42,0.)); float rings=cut(.5,fract(r*5.-uTime*.4));
    c=mix(uCol*1.25,uCore,cut(r,.34))*(lit*.7+.25)*(.85+.3*rings);
    c+=uCol*cut(.8,noise(vL.xz*9.+vL.y*7.))*.5; c+=uCol*.12;
  } else {
    // what floats inside, ray traced through the gel: a core, berries, coins or bones
    vec3 o=vL-vec3(0.,.42,0.); int kd=int(uSort+.5); int cn=kd==0?2:kd==1?5:kd==2?1:kd==5?7:4; float near=9.;
    for(int i=0;i<7;i++){ if(i>=cn) break; float f=float(i),t=uTime*.5+uPhase; float R=kd==2?.30:kd==1?.13:kd==0?(i==0?.24:.12):kd==5?.17:.12; float A=kd==2?0.:kd==0?float(i)*.3:kd==5?.36:.24;
      vec3 q=vec3(sin(f*2.4+t)*A,(sin(f*1.7+t*1.3)*.5)*A,cos(f*2.4+t)*A); vec3 u=o-q; float b=dot(u,rd); float h=b*b-dot(u,u)+R*R;
      if(h>0.){ float z=-b-sqrt(h); if(z<near){ near=z; vec3 n=normalize(u+rd*z); if(kd==3) n=normalize(n*vec3(1.,.35,1.)); float e=.5+.5*dot(n,normalize(vec3(-.6,.7,.3))); vec3 cc=kd==0&&i==0?uCore:kd==5&&i>3?vec3(.85,.8,.6):kd==1?uCore*(1.2+.4*f):uCore; vec3 k2=cc*(lit*.5+.3)*(e*1.25+.0); k2+=(kd>=3?uCore*.45:vec3(0))*cut(.88,e); c=mix(c,k2,.62*smoothstep(0.,.04,h)); } } }
    for(int i=0;i<7;i++){ float f=float(i); vec3 q=vec3(sin(f*2.4+uPhase)*.5,fract(uTime*(.16+f*.05)+f*.27+uPhase)*.85,cos(f*3.1+uPhase)*.45);
      vec3 u=vL-q; float bb=dot(u,rd); float hh=bb*bb-dot(u,u)+.0065; if(hh>0.) c+=uCol*(hh<.002?.65:hh>.0052?.5:.08); }
    // a darker seam where the gel rests on the ground, and streaks running down
    c*=.72+.28*smoothstep(.0,.16,vL.y); c*=1.+.16*cut(.62,noise(vec2(atan(vL.z,vL.x)*4.,vL.y*2.2-uTime*.35)));
    if(uEyes>.5&&vL.z>0.){
      float ax=abs(vL.x),sd=vL.x>0.?1.:-1.; vec2 e=vec2(ax-.255,vL.y-.55); float lidK=uAnger>.5?.55:.0;
      float lidY=.115-lidK*.13-(ax-.255)*(uAnger>.5?-.75:.12); // brow line
      float ed=length(e*vec2(1.12,uBlink*.92));
      if(ed<.172) c=mix(c,uDeep*.35,.8);
      if(ed<.150&&e.y<lidY){ vec2 g=e+vec2(sd*sin(uTime*.7+uPhase)*.012,0.); float ir=length(g*vec2(1.12,.92*uBlink));
        c=uAnger>.5?vec3(1.5,.72,.2):vec3(1.02,1.06,1.); if(ir<.118) c=uAnger>.5?vec3(1.7,.3,.06):mix(uDeep*.8,uCol*.9,smoothstep(.02,-.09,g.y)); if(ir<.072) c=vec3(.01,.012,.03);
        if(length(e-vec2(-sd*.042,.05))<.034||length(e-vec2(sd*.04,-.052))<.017) c=vec3(1.7); if(e.y>lidY-.022) c*=.35; }
      else if(ed<.172&&e.y>=lidY) c=mix(uCol*.85,uDeep,.35)*(lit*.4+.35);
      if(uAnger<.5&&length((vec2(ax-.40,vL.y-.40))*vec2(1.,1.7))<.06) c=mix(c,vec3(1.1,.45,.45)*(lit*.4+.3),.55);
      float mw=.115+.05*uMouth; vec2 mq=vec2(vL.x,vL.y-.315); float smile=mq.y-(uAnger>.5?-1.6:1.9)*mq.x*mq.x+.012;
      if(uMouth<.18){ if(ax<mw&&abs(smile)<.017) c=vec3(.012,.02,.03); }
      else { float mh=.035+.105*uMouth; vec2 mm=(mq+vec2(0.,.03*uMouth))/vec2(mw,mh); float md=dot(mm,mm); if(md<1.25) c=uDeep*.25; if(md<1.){ c=vec3(.16,.01,.05); if(mm.y<-.25&&length(mm-vec2(0.,-.95))<.75) c=vec3(1.,.28,.36)*(lit*.3+.4); float tx=abs(fract(mm.x*2.5+.5)-.5)*2.; if(mm.y>.95*sqrt(max(0.,1.-mm.x*mm.x))-.42*tx) c=vec3(1.1,1.05,.92); } }
    }
  }
  float rim=pow(1.-ndv,2.2); c+=uCol*rim*(uAmbHi*1.6+uSunCol*.28*sh);
  vec3 H=normalize(uSunDir+uView); float s=pow(max(dot(N,H),0.),34.);
  c+=uSunCol*smoothstep(.42,.7,s)*(.22+.42*sh);
  vec3 R=reflect(-uView,N); c+=envCol(R)*.13; c+=uCol*.05; c+=uRim*rim;
  if(uShield>0.){ float hx=noise(vL.xy*7.+uTime*.6); c=mix(c,vec3(.7,1.,.55)*(.35+rim*1.8+cut(.62,hx)*.4),uShield*.62); }
  c=statusFx(c,vP,N,uFx);
  c=mix(c,uCol*1.5+vec3(.35,.34,.28),uFlash*.7);
  put(fogged(c,vP),N,.7);
}`;

export const fxVert = /* glsl */ `
attribute vec4 iPos; attribute vec4 iCol; attribute vec4 iDat; // xyz,size ; rgb,alpha ; rot,stretch,shape+seed,additive
uniform vec3 uBR,uBU; varying vec2 vUv; varying vec4 vC; varying float vS,vA,vL;
void main(){
  float c=cos(iDat.x),s=sin(iDat.x); vec2 q=position.xy*iPos.w; q.x*=iDat.y; q=mat2(c,s,-s,c)*q;
  vec3 p=iPos.xyz+uBR*q.x+uBU*q.y; vUv=position.xy*2.; vC=iCol; vS=iDat.z; vA=iDat.w; vL=iDat.y;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
export const FXCOMMON = /* glsl */ `
${CUT}
precision highp float; uniform highp sampler2D uDepth; uniform float uFxDepth,uTime,uClipY; uniform vec2 uRes,uPix; out vec4 o;
${NOISE}
void depthCut(float bias){ if(uFxDepth>.5&&gl_FragCoord.z>texture(uDepth,gl_FragCoord.xy/uRes).r+bias) discard; }
/** Fades out over the last m metres before something solid, so smoke and flames never end in a hard line. */
float soft(float m){ return uFxDepth>.5?clamp((texture(uDepth,gl_FragCoord.xy/uRes).r-gl_FragCoord.z)*89.9/m,0.,1.):1.; }
/** From the deep shade of a colour through the colour itself to its hot core. Keeps effects from burning out to plain white. */
vec3 ramp(vec3 c,float k){
  float m=max(c.r,max(c.g,c.b))+.001; vec3 h=c/m;
  vec3 q=mix(h*h*.38,pow(h,vec3(1.45))*1.4,smoothstep(0.,.6,k));
  return mix(q,pow(h,vec3(.95))*1.95+.05,smoothstep(.85,1.4,k))*clamp(m*.42,0.,1.2);
}
mat2 turn(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
/** Shadow swallows light: near black inside, and the colour only burns along its edge. */
vec3 ink(vec3 c,float rim){ return mix(vec3(.010,.005,.022),ramp(c,.45+rim*.5),rim); }
`;
export const fxFrag = /* glsl */ `
${FXCOMMON}
in vec2 vUv; in vec4 vC; in float vS,vA,vL;
void main(){
  depthCut(.0008); int kind=int(floor(vS+.5)); float sd=(vS-float(kind))*1.25+.5; // seed, 0..1
  float r=length(vUv),a=1.,occ=1.; vec3 col=vC.rgb;
  if(kind==0){ a=max(0.,1.-r); a*=a*(.6+.4*a); }
  else if(kind==1){ // a spark: a dot while it stands still, a comet when it flies
    float w=mix(1.,mix(.18,1.,smoothstep(-1.,.55,vUv.x)),smoothstep(1.1,1.6,vL)); float d=length(vec2(vUv.x,vUv.y/w)); a=smoothstep(1.,.55,d);
    float m=max(col.r,max(col.g,col.b)); if(vA>.6&&m>1.){ a*=.55+.45*smoothstep(-1.,.4,vUv.x); col=ramp(col*1.15,.45+(1.-d)*.9); } }
  else if(kind==2){ vec2 q=sqrt(abs(vUv)); float k=q.x+q.y; a=smoothstep(1.04,.72,k)+.5*pow(max(0.,1.-r),3.); col=mix(col,vec3(max(col.r,max(col.g,col.b))),.5*smoothstep(.9,.5,k)); }
  else if(kind==3){ vec2 q=abs(vUv); a=cut(q.x+q.y*q.y*1.6,.8)*cut(q.y,.75); a*=.8+.4*cut(0.,vUv.y); }
  else if(kind==4){ a=cut(r,1.)*cut(.86,r)+.35*smoothstep(1.,.86,r)*smoothstep(.45,.86,r); }
  else if(kind==5){ // smoke, lit from above and torn apart as it thins
    vec2 q=vUv*1.25+sd*19.; float n=noise(q+vec2(0.,-uTime*.25))*.6+noise(q*2.3+uTime*.2)*.4; float d=1.-r-(n-.42)*.75; a=smoothstep(.02,.5,d)*smoothstep(1.,.8,r)*smoothstep(-.1,.25,vC.a+d-.35)*soft(.45);
    col*=.62+.75*smoothstep(-.7,.8,vUv.y+(n-.5)*2.2); }
  else if(kind==6){ // a tongue of fire that burns away from its edges
    vec2 q=vUv; float n=noise(vec2(q.x*2.1+sd*31.,q.y*1.7-uTime*3.6+sd*9.))*.62+noise(vec2(q.x*4.6-sd*17.,q.y*3.4-uTime*6.))*.38;
    q.x+=(n-.5)*.9*(q.y+1.); float f=1.-length(vec2(q.x*(1.75+.9*q.y),q.y*1.02))-(n-.30)*(.95+.55*q.y)-(1.-vC.a)*.5; a=smoothstep(.0,.2,f)*smoothstep(1.,.86,max(abs(vUv.x),abs(vUv.y)))*soft(.3); col=ramp(col,f*1.35); occ=4.; }
  else if(kind==7){ // snow crystal
    float an=atan(vUv.y,vUv.x)+sd*3.; float t=abs(mod(an,1.0472)-.5236); vec2 q=r*vec2(cos(t),sin(t)); float d=min(q.y,min(abs(dot(q-vec2(.42,0.),vec2(-.5,.866))),abs(dot(q-vec2(.68,0.),vec2(-.5,.866)))+step(.3,q.y)));
    a=smoothstep(.09,.04,d)*smoothstep(1.,.92,r)+.22*max(0.,1.-r); }
  else if(kind==8){ float e=pow(max(0.,1.-abs(vUv.x)),1.4)*.92; a=smoothstep(e,e*.55,abs(vUv.y)); col=mix(col,vec3(2.),smoothstep(e*.5,e*.2,abs(vUv.y))); }
  else if(kind==9){ // splinter of ice or glass, turned as it falls
    vec2 q=vUv; float w=.34*(1.-pow(abs(q.x*.98),1.5)); float d=abs(q.y)/max(w,.001); a=cut(d,1.)*cut(abs(q.x),.97); float f=q.y>w*.2?1.25:q.y>-w*.35?.72:.45; f+=smoothstep(.75,1.,d)*.5; col=col*f*.55+vec3(.5,.55,.6)*smoothstep(.12,.0,abs(q.y-w*.2))*.8; occ=6.; }
  else if(kind==11){ // a drop of shadow, drawn out behind when it flies
    float w=mix(1.,mix(.12,1.,smoothstep(-1.,.6,vUv.x)),smoothstep(1.1,1.6,vL)); float d=length(vec2(vUv.x,vUv.y/w)); a=smoothstep(1.,.78,d); col=ink(col,smoothstep(.45,.95,d)); occ=1.; }
  else if(kind==12){ // smoke of shadow: hard torn edges that glow
    vec2 q=vUv*1.5+sd*19.; float n=noise(q*1.3+vec2(uTime*.3,-uTime*.7))*.5+noise(q*3.4-uTime*.5)*.5; float d=1.-r-(n-.34)*1.35-(1.-vC.a)*.5; a=smoothstep(.0,.16,d)*smoothstep(1.,.85,r)*soft(.3); col=ink(col,smoothstep(.26,.04,d)*.55); }
  else if(kind==13){ // a curl of wind
    vec2 q=vUv; float an=atan(q.y,q.x)/6.28318+.5; float d=abs(r-mix(.42,.86,an)); a=smoothstep(.16*an+.015,.0,d)*smoothstep(0.,.35,an)*smoothstep(1.,.93,an); col=ramp(col,.35+a*.6); occ=5.; }
  else { // floating glyph
    vec2 q=vUv*1.35; float d=9.; for(int i=0;i<4;i++){ vec2 A=floor(hash2(vec2(sd*91.,float(i)))*2.99)-1.,B=floor(hash2(vec2(sd*57.+3.,float(i)))*2.99)-1.; A*=vec2(.5,.8); B*=vec2(.5,.8); vec2 pa=q-A,ba=B-A; d=min(d,length(pa-ba*clamp(dot(pa,ba)/max(dot(ba,ba),.01),0.,1.))); }
    a=smoothstep(.17,.07,d)+.3*smoothstep(.55,.0,d)*smoothstep(1.,.7,r); }
  a*=vC.a; if(a<.012) discard; a=min(a,1.4); o=vec4(col*a,min(1.,a*(1.-vA)*1.+a*(occ-1.)*.12*vA));
}`;

/** Round things that are drawn as a sphere on a flat sheet. The numbers match ORB in orbs.ts. */
export const orbVert = /* glsl */ `
attribute vec4 iPos; attribute vec4 iCol; attribute vec4 iDat; // xyz,radius ; rgb,k ; kind,seed,heading on the screen,strength
uniform vec3 uBR,uBU,uView; varying vec2 vP; varying vec4 vC; varying vec3 vD; varying float vA;
void main(){
  int k=int(iDat.x+.5); float e=k==0||k==5?2.9:k==2?2.4:k==1?2.:k==6?1.8:k==8?1.7:k==9?2.1:1.3;
  float c=cos(iDat.z),s=sin(iDat.z); vec2 q=position.xy*2.*e; vP=q; q=mat2(c,s,-s,c)*q*iPos.w;
  vC=iCol; vD=iDat.xyw; vA=iDat.z; vec3 p=iPos.xyz+uBR*q.x+uBU*q.y+uView*iPos.w*(k==3||k==7?.95:.45);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
export const orbFrag = /* glsl */ `
${FXCOMMON}
in vec2 vP; in vec4 vC; in vec3 vD; in float vA; uniform vec3 uBR,uBU,uView,uSunDir;
vec3 globe(vec2 p){ vec2 q=turn(vA)*p; return uBR*q.x+uBU*q.y+uView*sqrt(max(0.,1.-dot(p,p))); }
void main(){
  depthCut(.0004); int kind=int(vD.x+.5); float sd=vD.y,k=vC.a,r=length(vP),t=uTime; vec2 p=vP; vec3 c=vC.rgb; float a=0.,al=.5;
  if(kind==0||kind==5){ // a burning ball with its tail behind it, and one with a stone inside
    float tl=max(0.,-p.x); vec2 q=vec2(p.x*1.15+t*7.,p.y*1.5)+sd*17.; float n=noise(q)*.6+noise(q*2.2+vec2(t*5.,0.))*.4;
    float f=1.12-length(vec2(p.x>0.?p.x:p.x*.40,p.y*(1.+tl*.3)))-(n-.45)*(.35+tl*.65); a=smoothstep(0.,.16,f); c=ramp(vC.rgb,f*1.05+.05+.12*n); al=.8;
    float g=exp(-r*r*.55)*.28; if(kind==5&&r<.84){ vec3 N=globe(p/.84); mat2 m=turn(t*5.+sd*9.); N.xy=m*N.xy; vec3 W=N*2.1+sd*7.; float u=noise(W.xy+W.z*1.7)*.6+noise(W.yz*2.3+W.x)*.4; float cr=smoothstep(.045,.0,abs(u-.5));
      float li=.35+.65*max(0.,dot(globe(p/.84),uSunDir)); vec3 st=vec3(.10,.065,.05)*li*(.6+u)+ramp(vC.rgb,cr*1.2)*cr+vC.rgb*.16*smoothstep(-.2,1.,p.x); c=mix(c,st,smoothstep(.84,.78,r)*(1.-.35*smoothstep(.2,.9,p.x))); a=max(a,smoothstep(.84,.78,r)); al=1.; }
    c=c*a+vC.rgb*g*.35*(1.-a); a=min(1.,a+g*.2); o=vec4(c*vD.z,a*al*vD.z); if(a<.01) discard; return; }
  else if(kind==1){ // bound magic: threads that crawl around inside a shell
    float z=sqrt(max(0.,1.-r*r)); vec2 q=turn(r*2.6-t*3.2+sd*6.)*p*(1.6+z*.5); float s=noise(q*1.5+sd*31.),s2=noise(turn(t*2.1-r*3.)*p*2.7+9.); float th=smoothstep(.10,.0,abs(s-.5))+.6*smoothstep(.07,.0,abs(s2-.5));
    float in1=smoothstep(1.,.93,r); a=in1*(.34+pow(r,5.)*.7+th*.55)+exp(-r*r*7.)*1.; float h=max(0.,1.-(r-.9)/1.05); a+=(1.-in1)*h*h*h*.34; c=ramp(c,a*.92); al=.62; }
  else if(kind==2){ // a hole in the world, with its ring of torn light
    vec2 d=turn(.32)*p; float hole=smoothstep(.70,.66,r); vec2 q=vec2(d.x,d.y*3.1); float rr=length(q); float sp=noise(turn(-t*4.5+3./max(rr,.3))*q*1.6+sd*9.); float band=smoothstep(.85,1.05,rr)*smoothstep(2.25,1.15,rr)*(.35+1.1*sp);
    float lens=smoothstep(.17,.0,abs(r-.80))*(.5+.8*noise(turn(t*3.)*p*3.))*1.1+smoothstep(.035,.0,abs(r-.70))*1.1; float front=smoothstep(.08,-.06,d.y); float over=band*max(front,1.-hole);
    a=max(over,lens*(1.-hole*.0)*(1.-smoothstep(.0,1.,over))); float halo=exp(-max(0.,r-.7)*2.2)*.42*(1.-hole); c=ramp(vC.rgb,a*.95)*min(1.,a*1.2)+vC.rgb*halo*.22; float opaque=max(hole,min(1.,a*.8+halo*.6)); o=vec4(c*vD.z,opaque*vD.z); if(opaque<.01) discard; return; }
  else if(kind==3){ // a dome over a place where time drags
    if(r>1.) discard; vec3 N=globe(p); if(N.y<0.) discard; float z=dot(N,uView); vec2 h=N.xz/(.55+N.y)*3.; const vec2 S=vec2(1.,1.732); vec2 A=mod(h,S)-S*.5,B=mod(h-S*.5,S)-S*.5; vec2 g=dot(A,A)<dot(B,B)?A:B; g=abs(g); float e=max(g.x,dot(g,S*.5)); vec2 id=h-(dot(A,A)<dot(B,B)?A:B);
    float w=fract(t*.32+sd)*1.5; float wv=smoothstep(.16,.0,abs(1.-N.y-w)); float line=smoothstep(.43,.485,e); a=.05+.75*pow(1.-z,3.)+line*(.13+.55*wv)+.18*wv*hash(id)+smoothstep(.07,.0,N.y)*.7; a*=smoothstep(0.,.35,k)*smoothstep(1.,.93,k); c=ramp(c,a); al=.35; }
  else if(kind==4){ // an explosion: white, then colour, then smoke
    float e=1.-pow(1.-k,3.4),R=.32+.88*e; float q=r/R; vec2 u=p*1.5/(.5+R*.6)+sd*23.; float n=noise(u-vec2(0.,t*.7))*.58+noise(u*2.3+vec2(t*.6,-t))*.42; float bil=1.-abs(n*2.-1.);
    float f=1.-q+(bil-.62)*.62; a=smoothstep(0.,.16,f)*smoothstep(1.28,1.12,r); a*=smoothstep(k*1.5-.62,k*1.5-.36,n+(1.-q)*.18); float heat=f*.75+(1.-k*2.3)*.62+(n-.5)*1.15; vec3 h=vC.rgb/(max(vC.r,max(vC.g,vC.b))+.001);
    c=mix(h*h*.09+vec3(.035),ramp(vC.rgb,heat*.8),smoothstep(-.12,.3,heat)); al=.94; a*=soft(.5); }
  else if(kind==6){ // a ball of lightning
    float s=floor(t*22.)*3.71+sd*40.; float n=noise(p*2.1+s),m=noise(p*3.7-s*1.3); float th=smoothstep(.075,.0,abs(n-.5))+.7*smoothstep(.06,.0,abs(m-.5)); a=th*exp(-r*r*1.05)*smoothstep(1.7,.7,r)+exp(-r*r*5.)*1.1+exp(-r*r*1.4)*.22; c=ramp(c,a*.95); al=.4; }
  else if(kind==7){ // a shell of force on its way out
    float R=.25+.95*(1.-pow(1.-k,2.6)); float q=r/R; if(q>1.) discard; vec3 N=globe(p/R); if(N.y<-.02) discard; float n=noise(N.xz*4.+vec2(N.y*3.,sd*9.)); a=(pow(q,7.)*.95+pow(q,2.)*.16*(.4+n)+smoothstep(.12,.0,N.y)*.25)*(1.-k)*(1.-k*k)*(.55+.75*n); c=ramp(c,a*1.1); al=.3; }
  else if(kind==9){ // shadow bursts open: black, with spikes that tear loose
    vec2 d=p/max(r,.001); float e=1.-pow(1.-k,3.); float n=noise(d*2.3+sd*21.),m=noise(d*6.3+sd*43.+t*.6); float R=(.42+.42*n+1.25*pow(m,3.2))*(.35+.75*e); float f=R-r; float tear=noise(p*2.6+sd*9.-vec2(0.,t*.8))*.65+noise(p*6.+t)*.35-(k*1.5-.62); float b=min(f*3.,tear); a=smoothstep(0.,.07,b)*soft(.35); if(a<.01) discard;
    float rim=smoothstep(.34,.03,b)*(1.-k*.6); float th=mix(.96,.5,smoothstep(.25,.7,k)*(1.-rim)); o=vec4(ink(vC.rgb,rim)*a*th*vD.z,a*th*vD.z); return; }
  else if(kind==10||kind==11){ // a coat of flame, or of shadow, that burns around somebody
    float y=(p.y+1.)/2.25; if(y<0.||y>1.) discard; float n=noise(vec2(p.x*2.1+sd*9.,p.y*1.5-t*3.1))*.6+noise(vec2(p.x*4.7-sd*5.,p.y*3.3-t*5.2))*.4; float w=.86*smoothstep(-.04,.16,y)*pow(1.-y,.55); float x=abs(p.x+(n-.5)*.7*y)/max(w,.01); float f=1.-x-(n-.38)*1.15*(.25+y); float open=1.-.93*smoothstep(.22,.62,f)*smoothstep(1.,.45,y);
    a=smoothstep(0.,.16,f)*open*soft(.3); if(a<.01) discard; if(kind==10){ o=vec4(ramp(vC.rgb,f*1.5+.1)*a*vD.z,a*.7*vD.z); return; } float rim=smoothstep(.20,.02,f); o=vec4(ink(vC.rgb,rim)*a*vD.z,a*.9*vD.z); return; }
  else { // a spear of ice
    float w=.30*(p.x>.35?(1.5-p.x)/1.15:1.-pow((.35-p.x)/1.75,2.)); float d=abs(p.y)/max(w,.001); float in1=cut(d,1.)*cut(abs(p.x),1.42); float f=p.y>w*.25?1.05:p.y>-w*.4?.62:.36; f+=.6*smoothstep(.80,1.,d)+.35*cut(.62,noise(p*vec2(3.,9.)+sd*9.)); vec3 h=vC.rgb/(max(vC.r,max(vC.g,vC.b))+.001);
    float hal=exp(-dot(p*vec2(.75,1.9),p*vec2(.75,1.9))*1.6)*.2; c=mix(ramp(vC.rgb,.5)*hal,(pow(h,vec3(.6))*f)*1.15,in1); a=max(in1,hal*.5); o=vec4(c*vD.z,(in1*.92+hal*.12)*vD.z); if(a<.01) discard; return; }
  a*=vD.z; if(a<=.008) discard; a=min(a,1.3); o=vec4(c*a,min(1.,a)*al);
}`;

export const ribbonVert = /* glsl */ `
attribute vec2 aT; varying vec2 vT; varying vec3 vP; void main(){ vT=aT; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
export const ribbonFrag = /* glsl */ `
${FXCOMMON}
in vec2 vT; in vec3 vP; uniform vec3 uCol; uniform float uPow;
void main(){
  depthCut(.001); float age=vT.x,v=vT.y; if(age>=1.) discard; float left=1.-age;
  float str=noise(vec2(v*22.,age*3.))*.65+noise(vec2(v*47.+9.,age*5.))*.35; // fine lines drawn out along the cut
  float a=pow(left,1.5)*pow(v,2.2)*(.25+.95*str)*smoothstep(age*.9-.25,age*.9+.2,str+v*.35); a+=smoothstep(.80,.97,v)*left*left*left*.45; if(a<=.004) discard; a=min(a,1.3);
  o=vec4(ramp(uCol*1.5,a*.88)*a*uPow,a*.7);
}`;

export const discVert = /* glsl */ `
varying vec2 vUv; varying vec3 vP; void main(){ vUv=position.xz; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
/** Flat ground effects. The numbers match DISC in fx.ts. */
export const discFrag = /* glsl */ `
${FXCOMMON}
in vec2 vUv; in vec3 vP; uniform vec3 uCol; uniform float uK,uKind,uSeed,uArc,uRad;
/** Nearest cell, the seam between cells, and the number of the cell. */
vec3 cells(vec2 x){ vec2 n=floor(x),f=fract(x); vec3 m=vec3(9.,9.,0.); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),h=hash2(n+g); float d=length(g+h*.86+.07-f); if(d<m.x) m=vec3(d,m.x,h.x); else if(d<m.y) m.y=d; } return vec3(m.x,m.y-m.x,m.z); }
/** A drawn line with a glow around it. */
float line(float d,float w){ d=abs(d); return cut(d,w)+.34*smoothstep(w*7.,0.,d); }
float glyph(vec2 q,float s){ float d=9.; for(int i=0;i<4;i++){ vec2 A=(floor(hash2(vec2(s,float(i)))*2.99)-1.)*vec2(.5,.8),B=(floor(hash2(vec2(s+37.,float(i)))*2.99)-1.)*vec2(.5,.8); vec2 pa=q-A,ba=B-A; d=min(d,length(pa-ba*clamp(dot(pa,ba)/max(dot(ba,ba),.01),0.,1.))); } return smoothstep(.2,.08,d); }
/** Danger on the ground, or shelter when it is green. e: metres in from the edge, f: metres behind the front that fills it. uSeed is how much it concerns the player. */
vec4 warn(float e,float f){
  float heed=clamp(uSeed,0.,1.),safe=step(uCol.r,uCol.g),wide=smoothstep(7.,11.,uRad)*(1.-safe),in1=step(0.,f)*(1.-safe),last=smoothstep(.72,1.,uK)*(1.-safe);
  float thick=.1+.1*smoothstep(.4,1.8,uKind>8.5?uArc*1.6:uRad);
  float rim=smoothstep(.07,.09,e)*(1.-smoothstep(thick-.03,thick+.01,e)),edge=smoothstep(.0,.02,e)*(1.-smoothstep(thick+.05,thick+.13,e)),glow=exp(-max(0.,e-.15)*3.2),front=smoothstep(.09,.03,abs(f))*(1.-safe)*(1.-wide*.5);
  float fill=mix(.15,.46,in1)*mix(1.,.34,wide)+glow*.22+last*.12+safe*.16; fill*=mix(.45,1.,heed); float line=max(rim,front*.22)*mix(.6,1.,heed);
  vec3 hot=mix(uCol,vec3(3.,1.75,1.),(1.-safe)*(.2+.5*last)); vec3 c=mix(uCol*.34,hot*mix(.7,1.,heed),line); float a=max(max(fill,line),edge*.8*mix(.55,1.,heed)); c*=1.-.92*edge*(1.-line); return vec4(c*a,a); }
float poly(float an,float r,float n){ return r*cos(mod(an,6.28318/n)-3.14159/n); }
void main(){
  depthCut(.0042); int kind=int(uKind+.5); float r=length(vUv); if(kind!=9&&r>1.) discard; float an=atan(vUv.y,vUv.x); float a=0.,al=.4; vec3 c=uCol; float px=1.6/(uRad*48.);
  if(kind==0){ // pressure wave: a sharp front that drags dust behind it
    float e=1.-pow(1.-uK,2.6); vec2 d=vUv/max(r,.001); float n=noise(d*7.+uSeed),m=noise(d*19.+vec2(uSeed,r*1.5)); float R=e*(.93+.05*n); float q=R-r; float tail=smoothstep(.34*(1.-uK*.5)+.05,0.,q)*step(0.,q); a=tail*tail*(.25+.85*m)*(1.-uK)+smoothstep(.022,.0,abs(q))*(1.-uK)*1.1; a*=smoothstep(.0,.12,r); c=ramp(uCol,a*.95); a=min(a,1.); al=.72; }
  else if(kind==1){ // cracks: a dark gap with light far down
    float n=9.; float ca=an+(noise(vec2(r*7.,uSeed))-.5)*1.1; float id=floor(ca/6.2832*n); float s=abs(fract(ca/6.2832*n+hash(vec2(id,uSeed))*.4)-.5)*r; float len=.45+.53*hash(vec2(id,uSeed+3.)); float w=(1.-r/len)*.066*smoothstep(0.,.08,uK)*(1.-.75*smoothstep(.3,.8,uK)); w*=.6+.8*noise(vec2(r*19.,id+uSeed)); if(r>len) w=-1.;
    float ring=abs(r-.34-.1*(noise(vec2(an*3.,uSeed))-.5)); float br=cut(ring,.012)*cut(.45,noise(vec2(an*4.,uSeed+5.)))*smoothstep(0.,.1,uK); float in1=max(cut(s,w),br); float h=1.-smoothstep(.05,.85,uK),fade=.85*(1.-smoothstep(.35,.8,uK)); float glow=smoothstep(w+.09,w,s)*step(r,len)*h*.4;
    c=mix(vec3(.018,.013,.01),ramp(uCol,(.25+.62*smoothstep(w,w*.2,s))*(1.15-r*.6)),h*h*(.35+.65*smoothstep(w,.0,s))); a=in1*fade; c=c*a+ramp(uCol,.35)*glow*(1.-in1)*fade; a=max(a,glow*.25*fade); if(a<.01) discard; o=vec4(c,a); return; }
  else if(kind==2){ // danger: a circle, a cone when uArc is below pi, or a ring that runs outwards when it is above 8
    if(uArc>8.){ float d=(r-uK)*uRad; float crest=smoothstep(.17,.09,abs(d)),dark=smoothstep(.34,.2,abs(d-.02)),wake=smoothstep(-1.5,-.1,d)*step(d,0.); a=max(max(crest,dark*.7),wake*.4); if(a<.01) discard; c=mix(uCol*.05,uCol*.42,wake)*(1.-crest)+mix(uCol,vec3(3.,1.75,1.),.28)*crest; o=vec4(c*a,a); return; }
    float w=abs(atan(vUv.x,vUv.y)); if(w>uArc) discard; float e=(1.-r)*uRad; if(uArc<3.1) e=min(e,(uArc-w)*r*uRad); o=warn(e,(uK-r)*uRad); return; }
  else if(kind==3){ // a drawn circle of power
    float t=uTime*.35,b=an+t; float n=floor(clamp(uRad*8.,14.,34.)),q=(b/6.28318+.5)*n,id=floor(q); float cw=6.28318*.885/n; vec2 g=vec2((fract(q)-.5)*cw,r-.885)/.052;
    a=line(r-.972,.009)+line(r-.80,.006)+glyph(g,id+floor(uSeed))*(.75+.35*sin(uTime*5.+id*2.4))*cut(abs(r-.885),.075); float in1=cut(r,.80);
    a+=in1*(line(poly(an-t*1.6,r,3.)-.397,.007)+line(poly(an-t*1.6+1.0472,r,3.)-.397,.007)); a+=line(r-.392,.006)*.9; float da=cut(.45,fract((an+t*4.)/6.28318*12.)); a+=cut(abs(r-.31),.018)*da*.8; a+=cut(r,.39)*line(poly(an+t*3.,r,4.)-.16,.007);
    float s=fract(uTime*.7+uSeed); a+=smoothstep(.09,.0,abs(r-s))*(1.-s)*.22+.10*smoothstep(1.,.2,r); a*=smoothstep(hash(vec2(id,uSeed))*.5+r*.4,hash(vec2(id,uSeed))*.5+r*.4+.12,uK*1.03); c=ramp(uCol,min(a,1.)*.72+.12); a=min(a,1.); al=.6; }
  else if(kind==4){ // poison
    float n=fbm(vUv*3.+uSeed+vec2(uTime*.15,-uTime*.1)); float e=1.-smoothstep(.72,1.,r+n*.35-.15); vec2 q=vUv*3.2+uSeed; vec3 v=cells(q+vec2(noise(q+uTime*.2),noise(q-uTime*.17))*.5); float bub=smoothstep(.34,.30,v.x)*smoothstep(.22,.30,v.x)+.35*smoothstep(.12,.05,length(vec2(v.x-.18)))*0.; a=e*uK*(.38+.28*smoothstep(.45,.62,n)+bub*.55*step(.35,v.z)); c=ramp(uCol,.18+a*.75); al=.85; if(uArc>8.){ float q=smoothstep(.07,.03,abs(r-.86)*uRad)*uK; a=min(1.,a*1.35); c=mix(c*.8,vec3(2.8,.4,.22),q); a=max(a,q); al=1.; } }
  else if(kind==5){ // burning ground
    vec2 q=vUv*uRad*1.1+uSeed; float n=fbm(q+vec2(0.,-uTime*.5)); vec3 v=cells(q*1.25+vec2(n*.8,-uTime*.12)); float e=1.-smoothstep(.55,.98,r+n*.42-.18); float vein=smoothstep(.26,.02,v.y); a=e*uK; float k=.10+vein*.75*(.55+.75*n)+.35*smoothstep(.55,.75,n); c=ramp(uCol,k); c=mix(vec3(.02,.008,.005),c,smoothstep(.08,.35,k)); al=.8; a*=.35+.65*smoothstep(.1,.5,k); }
  else if(kind==6){ // sheet of ice: plates, seams and frost growing along the rim
    vec2 q=vUv*uRad*.8+uSeed; vec3 v=cells(q); float fr=noise(vec2(an*8.,uSeed))*.6+noise(vec2(an*21.,uSeed+3.))*.4; float e=1.-smoothstep(.90,.93,r+fr*.17); float seam=smoothstep(.055,.0,v.y); float n=noise(q*6.); float fine=smoothstep(.06,.0,abs(noise(q*2.7+4.)-.5)); float gl=pow(max(0.,sin(v.z*40.+uTime*1.3+vP.x*2.)),12.);
    float grow=smoothstep(r-.12,r,uK*1.12); a=e*grow*(.20+.20*v.z+seam*.55+fine*.2+smoothstep(.62,.95,r+fr*.12)*.38*(.5+n)+gl*.3); c=ramp(uCol,.10+a*.8); al=.85; a=min(a,1.); }
  else if(kind==7){ // time bubble / safe zone: the face of a clock
    a=line(r-.965,.010); float tk=abs(fract(an/6.28318*12.+.5)-.5)/12.*6.28318*r; a+=cut(tk,.010)*cut(abs(r-.89),.045)*.9; float h1=abs(mod(an-uTime*1.4+3.14159,6.28318)-3.14159),h2=abs(mod(an-uTime*.3+3.14159,6.28318)-3.14159); a+=(smoothstep(.022,.008,h1*r)*cut(r,.80)+smoothstep(.03,.012,h2*r)*cut(r,.52))*.8+smoothstep(1.2,0.,mod(uTime*1.4-an,6.28318))*.16*cut(r,.8);
    for(int i=0;i<2;i++){ float q=fract(uTime*.3+float(i)*.5); a+=line(r-q,.004)*(1.-q)*.6; } a+=.07; a*=uK; c=ramp(uCol,a*.8+.1); a=min(a,1.); al=.5; }
  else if(kind==8){ // travelling ring, uK is the radius
    vec2 d=vUv/max(r,.001); float n=noise(d*9.+uSeed),m=noise(d*23.+uSeed); float q=uK-r; a=smoothstep(.026,.0,abs(q))*1.1+smoothstep(.22,0.,q)*step(0.,q)*(.15+.75*m); a*=(.7+.5*n)*(1.-uK*uK*.6); c=ramp(uCol,a*.95); a=min(a,1.); }
  else if(kind==9){ // danger strip: x -1..1, y 0..1, uArc is half its width
    if(abs(vUv.x)>1.||vUv.y<0.||vUv.y>1.) discard; o=warn(min((1.-abs(vUv.x))*uArc,min(vUv.y,1.-vUv.y)*uRad),(uK-vUv.y)*uRad); return; }
  else if(kind==11){ // scorched ground that glows in the cracks while it cools
    float n=fbm(vUv*3.4+uSeed); vec3 v=cells(vUv*uRad*1.5+uSeed+n); float e=1.-smoothstep(.45,.98,r+n*.55-.22); float cool=1.-smoothstep(.0,.62,uK); float w=.16*cool+.01; float hot=cool*smoothstep(w,0.,v.y)*smoothstep(.85,.25,r+n*.3); float af=(e*(1.-smoothstep(.6,1.,uK)))*.74; if(af<=.004) discard; vec3 dk=vec3(.014,.011,.012)*(.7+n); o=vec4(mix(dk*af,ramp(uCol*1.1,hot*1.1),min(1.,hot*1.3)*smoothstep(.1,.4,af)),af); return; }
  else if(kind==12){ // everything runs towards the middle
    vec2 q=turn(-uTime*2.2+2.6*log(r+.08))*vUv; float s=noise(q*4.2+uSeed)*.6+noise(q*9.+uSeed)*.4; float arm=smoothstep(.42,.8,s); a=(arm*.85+.15)*smoothstep(1.,.55,r)*smoothstep(.02,.25,r)*uK; c=ramp(uCol,a*.85); float dk=smoothstep(.95,.2,r)*uK*.72; o=vec4(c*a,min(1.,max(a*.5,dk))); if(dk+a<.01) discard; return; }
  else if(kind==13){ // rays thrown out along the ground
    vec2 d=vUv/max(r,.001); float n=noise(d*11.+uSeed)*.55+noise(d*27.+uSeed*2.)*.45; float e=1.-pow(1.-uK,3.); float len=e*(.25+1.25*n*n*1.6); a=smoothstep(.40,.72,n)*smoothstep(len,len*.35,r)*smoothstep(e*.75-.3,e*.75,r+.02)*(1.-uK)*1.5+exp(-r*r*16.)*(1.-uK)*(1.-uK)*.8; c=ramp(uCol,a*.85); a=min(a,1.); al=.75; }
  else if(kind==15){ // a pool of living shadow: arms reach out of it and draw back
    vec2 d=vUv/max(r,.001); float t=uTime,n=noise(d*2.6+uSeed+vec2(t*.35,-t*.2)),m=noise(d*6.5+uSeed*2.-t*.55); float e=(.44+.30*n+.55*pow(m,2.6)*1.5)*uK-r;
    vec2 q=turn(1.7*r-t*.8)*vUv*4.+uSeed; float v=smoothstep(.09,.0,abs(noise(q+noise(q*1.7+t*.3))-.5))*smoothstep(.0,.3,e); float rim=smoothstep(.055,.0,abs(e-.022)); a=smoothstep(0.,.02,e); if(a<.01) discard; o=vec4(ink(uCol,min(1.,rim+v*.26))*a,a*.93); return; }
  else if(kind==16){ // shadow thrown out along the ground
    vec2 d=vUv/max(r,.001); float n=noise(d*5.+uSeed),m=noise(d*13.+uSeed*2.); float k=1.-pow(1.-uK,3.2); float e=(.20+.95*n*n+.5*m*m)*k*(1.-uK*uK*.35)-r; float tear=smoothstep(uK*1.5-.75,uK*1.5-.55,noise(vUv*7.+uSeed)); a=smoothstep(0.,.025,e)*tear; float rim=smoothstep(.07,.0,abs(e-.02)); if(a<.01) discard; o=vec4(ink(uCol,rim*(1.-uK*.5))*a,a*.94); return; }
  else if(kind==17){ // wind racing round in a ring on its way out
    vec2 q=turn(-uK*5.+r*2.4)*vUv/max(r,.001); float n=noise(q*3.2+uSeed)*.6+noise(q*9.+uSeed)*.4; float R=.28+.66*(1.-pow(1.-uK,2.4)); float b=smoothstep(.24,.0,abs(r-R)); a=smoothstep(.45,.72,n)*b*(1.-uK)*1.5+smoothstep(.018,.0,abs(r-R-.13))*(1.-uK)*.8; c=ramp(uCol,a*.9); a=min(a,1.); al=.75; }
  else if(kind==18){ // a gash of molten light where a heavy blade went through the ground, along y
    vec2 q=vUv; float n=noise(vec2(q.y*7.+uSeed,3.))-.5,m=noise(q*vec2(16.,7.)+uSeed); float w=.17*(1.-q.y*q.y)*smoothstep(0.,.10,uK)*(.7+.6*m); float x=abs(q.x+n*.16); float cool=1.-smoothstep(.15,.8,uK); a=smoothstep(w,w*.6,x)*(1.-smoothstep(.75,1.,uK)); float gl=smoothstep(w+.20,w*.5,x)*(1.-q.y*q.y)*cool*.5; vec3 hot=ramp(uCol,(1.1-x/max(w,.01)*.6)*cool); c=mix(vec3(.02,.014,.010),hot,smoothstep(.02,.35,cool))*a+ramp(uCol,.4)*gl*(1.-a); a=max(a,gl*.35); if(a<.01) discard; o=vec4(c,a); return; }
  else if(kind==14){ // the lantern's ring: uK is how far the flame has come, uArc is 1 while someone feeds it
    float t=fract(atan(vUv.x,-vUv.y)/6.2832+.125),on=cut(t,uK),beat=.6+.4*sin(uTime*5.); float rim=cut(abs(r-.955),.026),line=cut(abs(r-.90),.007)+cut(abs(r-.995),.005);
    a=rim*mix(.16,1.,on)+line*mix(beat,.7,uArc)+cut(abs(r-.955),.045)*cut(abs(t-uK),.006)*1.2*step(.004,uK); a+=mix(.03,.075,uArc)*smoothstep(.1,.95,r);
    float w=fract(uTime*.5+r*2.5+abs(fract(an/6.2832*12.)-.5)*.35); a+=uArc*cut(w,.09)*.4*r*cut(r,.86)*(1.-smoothstep(.0,.2,.2-r)); a+=(1.-uArc)*cut(abs(fract(an/6.2832*24.+uTime*.25)-.5),.22)*rim*beat*.8;
    c=mix(uCol*vec3(1.1,.42,.3),uCol,max(uArc,on*rim)); }
  else { // lava pool
    vec2 q=vUv*uRad*.9+uSeed; float n=fbm(vUv*3.+uSeed); a=cut(r+n*.3,.95)*.92*uK; vec3 v=cells(q+vec2(fbm(q+uTime*.12),fbm(q-uTime*.1))*.7); c=ramp(uCol,.18+smoothstep(.22,.0,v.y)*.85+.25*n+smoothstep(.75,.95,r+n*.3)*.3); if(uArc>8.){ c*=.72; c=mix(c,vec3(3.,1.1,.3),smoothstep(.12,.04,abs(r+n*.3-.93)*uRad)); } o=vec4(c*a,a*.95); if(a<.05) discard; return; }
  if(a<=.01) discard; o=vec4(c*a,a*al);
}`;
export const beamFrag = /* glsl */ `
${FXCOMMON}
in vec2 vUv; in vec3 vP; uniform vec3 uCol; uniform float uK;
void main(){ // a pillar of light with strands that wind around it
  depthCut(.0005); float x=vUv.x,ax=abs(x),y=vUv.y,t=uTime; float n=noise(vec2(x*3.5,y*5.-t*2.4)),m=noise(vec2(x*11.,y*2.5-t*3.6));
  float up=pow(1.-y,1.35)*smoothstep(0.,.02,y+.012); float w=.55+.45*pow(1.-y,3.); float body=pow(max(0.,1.-ax/w),2.); float a=body*(.30+.65*n)*(.55+.7*m); a+=smoothstep(.16,.02,ax)*.62;
  for(int i=0;i<3;i++){ float ph=y*15.-t*7.+float(i)*2.094; float s=sin(ph)*.44*w; a+=smoothstep(.055,.0,abs(x-s))*(.45+.4*cos(ph))*.95; }
  a*=up*uK; if(a<=.004) discard; a=min(a,1.25); o=vec4(ramp(uCol*1.35,a)*a,a*.42); }`;
export const beamVert = /* glsl */ `
uniform vec3 uBR; varying vec2 vUv; varying vec3 vP; void main(){ vUv=vec2(position.x*2.,position.y); vec3 c=modelMatrix[3].xyz; vec3 s=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),1.); vP=c+uBR*position.x*s.x+vec3(0,position.y*s.y,0); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;

/** An upright door of light: the left and right of the screen, but standing straight up in the world. */
export const portalVert = /* glsl */ `
uniform vec3 uBR; out vec2 vP; void main(){ vP=position.xy; vec3 c=modelMatrix[3].xyz; vec3 w=c+uBR*position.x*length(modelMatrix[0].xyz)+vec3(0.,position.y*length(modelMatrix[1].xyz),0.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
export const portalFrag = /* glsl */ `
${FXCOMMON}
in vec2 vP; uniform vec3 uCol; uniform float uK;
void main(){ // torn light around a deep whirl
  depthCut(.0006); vec2 p=vP*1.38; float r=length(p),t=uTime,an=atan(p.y,p.x);
  float rag=(noise(vec2(cos(an),sin(an))*2.1+vec2(t*1.3,-t))-.5)*.20+(noise(vec2(cos(an),sin(an))*6.-t*2.2)-.5)*.09; float e=.94+rag-r;
  vec2 q=turn(3.2*(1.-r)-t*1.7)*p; float n=noise(q*3.1+t*.3),m=noise(turn(r*5.-t*2.6)*p*5.2+n*2.); float vein=smoothstep(.13,.0,abs(m-.5));
  float in1=smoothstep(-.01,.03,e),glow=exp(-max(0.,-e)*9.)*smoothstep(1.38,1.05,r),lip=exp(-abs(e)*15.);
  float k=lip*1.05+in1*(.10+n*.28+vein*.42*smoothstep(0.,.7,r)+exp(-r*r*7.)*.85); vec3 c=ramp(uCol,k)*(in1*(.25+k)+(1.-in1)*lip)+uCol*glow*(1.-in1)*.16;
  float a=max(in1,lip); a=max(a,glow*.12); if(a<.01) discard; o=vec4(c*uK,a*uK); }`;

/** Camera-facing beam between two world points, used for lasers, tethers and tongues. */
export const laserVert = /* glsl */ `
uniform vec3 uA,uB,uView; uniform float uW; varying vec3 vUv; void main(){ vec3 d=uB-uA; vec3 s=normalize(cross(d,uView)); vUv=vec3(position.x*2.,position.y*length(d),(1.-position.y)*length(d)); vec3 p=mix(uA,uB,position.y)+s*position.x*uW*3.2; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
export const laserFrag = /* glsl */ `
${FXCOMMON}
in vec3 vUv; uniform vec3 uCol; uniform float uK,uW;
void main(){
  depthCut(.0015); float x=vUv.x,L=vUv.y,t=uTime; float cap=min(1.,min(L,vUv.z*1.4)/(uW*2.2)); float w=.19*(.35+.65*uK)*sqrt(cap)+.001; float n=noise(vec2(x*2.6,L*1.6-t*17.)),m=noise(vec2(x*6.+4.,L*3.2-t*26.));
  float a=pow(max(0.,1.-abs(x)),1.7)*(.10+.72*n)*cap; a+=smoothstep(w*1.35,w*.55,abs(x)+(m-.5)*.12)*1.05;
  for(int i=0;i<2;i++){ float ph=L*4.2-t*21.+float(i)*3.1416; float s=sin(ph)*.52*(.6+.4*sin(L*1.1-t*3.)); a+=smoothstep(.085,.0,abs(x-s))*(.55+.4*cos(ph))*cap*.85; }
  a*=uK; if(a<=.006) discard; a=min(a,1.3); o=vec4(ramp(uCol*1.05,a)*min(a,1.15),a*.45); }`;

/** Afterimage of a hero. */
export const ghostFrag = /* glsl */ `
${FXCOMMON}
in vec3 vP,vN; uniform float uA,uDark; uniform vec3 uTint,uView;
void main(){ depthCut(0.); float e=1.-abs(dot(normalize(vN),uView)); float rim=smoothstep(.35,.95,e+(noise(vP.xz*9.+vP.y*7.-uTime*2.)-.5)*.35);
  vec4 g=vec4(uTint*uA*(.30+.75*rim),uA*.35); vec4 d=vec4(ink(uTint*3.4,rim*.9),1.)*min(1.,uA*1.15); o=mix(g,d,uDark); }`;

/** A crescent in the plane of the cut. x runs along the swing, y from the inner to the outer edge. */
export const slashVert = /* glsl */ `
uniform vec4 uArcs; varying vec2 vUv; void main(){ vUv=position.xy; float a=mix(uArcs.x,uArcs.y,position.x),r=mix(uArcs.z,uArcs.w,position.y);
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(sin(a)*r,0.,cos(a)*r,1.); }`;
export const slashFrag = /* glsl */ `
${FXCOMMON}
in vec2 vUv; uniform vec3 uCol; uniform float uK,uSeed,uPow,uShade;
void main(){
  depthCut(.0016); float u=vUv.x,k=uK; float head=1.-pow(1.-min(1.,k*2.3),2.4),tail=max(head-.72,0.)+(1.-max(head-.72,0.))*smoothstep(.10,1.,k); if(u>head||u<tail) discard;
  float along=(u-tail)/max(.001,head-tail),lead=smoothstep(1.,.74,along); // 0 at the fading tail, 1 at the blade
  float w=pow(along,.75)*(.35+.65*sqrt(max(0.,lead)))*(1.-k*.42)*.96+.012; float v=(vUv.y-(1.-w))/w; if(v<0.) discard;
  float n=noise(vec2(vUv.y*24.+uSeed,u*2.6+uSeed)),n2=noise(vec2(vUv.y*61.+uSeed*3.,u*4.-k)),n3=noise(vec2(vUv.y*9.-uSeed,u*7.-k*3.)); float str=n*.6+n2*.4;
  float body=pow(v,1.15)*(.42+1.0*str)*(.3+.7*along); body*=smoothstep(k*1.05-.32,k*1.05,str*.75+v*.32+along*.12); // breaks up into threads
  float edge=smoothstep(.86,.965,v)*smoothstep(1.,.992,v+.004)*(.35+.75*along)*(1.-k*.55); float rim=smoothstep(.45,.92,v)*.55*along*(.5+n3);
  if(uShade>.5){ // a cut of shadow: black through the middle, torn on the inside, lit along the edge
    float t=v+(str-.5)*.75-k*.55-(1.-along)*.35; float s=smoothstep(.16,.26,t)*(1.-k*k*k); float rm=min(1.,edge*1.3+smoothstep(.12,.0,abs(t-.24))*.75); if(s<.01&&edge<.02) discard; float q=max(s,edge*(1.-k)); o=vec4(ink(uCol*1.4,rm)*q*uPow,q*.96); return; }
  float a=(body*1.05+edge+rim)*(1.-k*k*k); if(a<=.006) discard; a=min(a,1.25); o=vec4(ramp(uCol*1.7,a*.9)*a*uPow,min(1.,a*.85));
}`;
export const zapVert = /* glsl */ `
varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
export const zapFrag = /* glsl */ `
${FXCOMMON}
in vec2 vUv; uniform vec3 uCol; uniform float uK;
void main(){ depthCut(.002); float x=abs(vUv.x); float f=.72+.28*noise(vec2(vUv.y*9.,uTime*31.)); float a=smoothstep(.30*uK+.05,.10*uK,x)*1.15+pow(1.-x,2.6)*.55*uK; a*=min(1.,uK*1.7)*f; if(a<=.006) discard; o=vec4(ramp(uCol*1.1,a)*min(a,1.2),a*.4); }`;
