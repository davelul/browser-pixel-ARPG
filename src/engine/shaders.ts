import { MAX_LIGHTS, MAX_PUSH, MAX_RIPPLES } from './globals';

export const NOISE = /* glsl */ `
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return noise(p)*.5+noise(p*2.03+7.1)*.3+noise(p*4.1+3.7)*.2; }
float b2(vec2 a){ a=floor(a); return fract(a.x/2.+a.y*a.y*.75); }
float bayer4(vec2 a){ return b2(.5*a)*.25+b2(a); }
`;

/** Grass tint, shared by the terrain and the blades so they melt together. */
export const GRASSCOL = /* glsl */ `
vec3 grassCol(vec2 p){
  float n=fbm(p*.33+4.), m=noise(p*1.7);
  vec3 c=mix(vec3(.035,.115,.045),vec3(.085,.20,.045),smoothstep(.3,.65,n));
  c=mix(c,vec3(.17,.235,.05),smoothstep(.55,.8,n+m*.18));
  return c;
}`;

export const COMMON = /* glsl */ `
precision highp float;
precision highp int;
uniform float uTime; uniform vec3 uSunDir,uSunCol,uAmbHi,uAmbLo,uFog,uView;
uniform vec2 uPix; uniform mat4 uShadowMat; uniform highp sampler2D uShadowMap; uniform float uShadowPx;
uniform vec4 uLP[${MAX_LIGHTS}]; uniform vec3 uLC[${MAX_LIGHTS}]; uniform float uClipY;
uniform vec4 uRip[${MAX_RIPPLES}]; uniform vec2 uRes; uniform vec3 uHero,uHeroPx;
${NOISE}
float tapShadow(vec3 c){ return step(c.z,texture(uShadowMap,c.xy).r); }
float shadowAt(vec3 p){
  vec3 c=(uShadowMat*vec4(p,1.)).xyz*.5+.5; c.z-=.0012;
  if(c.x<0.||c.y<0.||c.x>1.||c.y>1.) return 1.;
  float o=uShadowPx*.75;
  return (tapShadow(c+vec3(o,o,0))+tapShadow(c+vec3(-o,o,0))+tapShadow(c+vec3(o,-o,0))+tapShadow(c+vec3(-o,-o,0)))*.25;
}
vec3 envCol(vec3 R){
  float tree=noise(vec2(atan(R.z,R.x)*5.,R.y*3.))*.45;
  vec3 c=mix(vec3(.018,.05,.05),vec3(.42,.60,.66),smoothstep(.15,.75,R.y+tree-.12));
  float s=max(dot(R,uSunDir),0.);
  return c+uSunCol*(pow(s,10.)*.45+pow(s,60.)*1.6);
}
float dith(){ return bayer4(gl_FragCoord.xy+uPix)-.47; }
/** Banded, dithered cel lighting: sun + shadow map + sky ambient + point lights. */
vec3 shade(vec3 alb,vec3 N,vec3 P,float metal,float gloss,float trans,float ao){
  float dz=dith();
  float sh=floor(shadowAt(P+N*.05)*4.+.5+dz*.5)/4.;
  float k=smoothstep(-.08,.85,dot(N,uSunDir));
  k=floor(k*4.+.5+dz*.75)/4.;
  k=max(k,trans)*sh;
  vec3 lit=mix(uAmbLo,uAmbHi,N.y*.5+.5)*ao+uSunCol*k;
  vec3 pl=vec3(0);
  for(int i=0;i<${MAX_LIGHTS};i++){
    vec3 d=uLP[i].xyz-P; float r=uLP[i].w; float a=max(0.,1.-dot(d,d)/(r*r));
    if(a<=0.) continue;
    float q=a*a*(dot(N,normalize(d))*.6+.4);
    pl+=uLC[i]*max(0.,floor(q*7.+.5+dz*.9)/7.);
  }
  pl=min(pl,vec3(1.7));
  vec3 c=alb*(lit+pl);
  vec3 H=normalize(uSunDir+uView);
  float s=pow(max(dot(N,H),0.),mix(14.,80.,gloss));
  if(metal>0.){
    vec3 e=envCol(reflect(-uView,N))*(.45+.55*sh)+pl*.7;
    float lum=floor(dot(e,vec3(.33))*6.+.5+dz*.6)/6.;
    e*=(lum+.04)/(dot(e,vec3(.33))+.04);
    c=mix(c,c*.35+(alb*1.15+.04)*e*1.5,metal);
  }
  c+=uSunCol*step(.42+dz*.25,s)*gloss*sh*.9;
  float rim=pow(1.-max(dot(N,uView),0.),3.);
  c+=alb*uSunCol*step(.38+dz*.3,rim)*max(0.,dot(N,uSunDir)+.35)*sh*.55;
  return c;
}
vec3 fogged(vec3 c,vec3 P){
  float d=length(P.xz);
  float f=smoothstep(10.,24.,d)*.9;
  float s=max(0.,dot(normalize(P.xz+.001),normalize(uSunDir.xz)));
  vec3 fc=uFog+uSunCol*.085*s*s;
  return mix(c,fc,f*(1.-smoothstep(3.,14.,P.y)*.25));
}
`;

export const FRAG_OUT = /* glsl */ `
layout(location=0) out vec4 oCol;
layout(location=1) out vec4 oNrm;
void put(vec3 c,vec3 N,float edge){ oCol=vec4(c,1.); oNrm=vec4(N*.5+.5,edge); }
`;

const XFORM = /* glsl */ `
mat4 wm(){
#ifdef USE_INSTANCING
  return modelMatrix*instanceMatrix;
#else
  return modelMatrix;
#endif
}
vec3 wnrm(mat4 M,vec3 n){ mat3 m=mat3(M); vec3 s=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])); return normalize(m*(n/max(s,vec3(1e-6)))); }
`;

export const solidVert = /* glsl */ `
attribute vec3 aCol; attribute vec4 aMat;
varying vec3 vP,vN,vCol,vL; varying vec4 vMat;
uniform float uTime;
${XFORM}
void main(){
  mat4 M=wm(); vec4 w=M*vec4(position,1.);
  w.x+=aMat.w*sin(uTime*1.6+w.x*.7+w.z)*.07; w.z+=aMat.w*cos(uTime*1.3+w.z*.8)*.05;
  vP=w.xyz; vL=position; vN=wnrm(M,normal); vCol=aCol; vMat=aMat;
  #ifdef USE_INSTANCING_COLOR
  vCol*=instanceColor;
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

/** aMat = (metal, emissive, pattern, wind) */
export const solidFrag = /* glsl */ `
${COMMON}${FRAG_OUT}
in vec3 vP,vN,vCol,vL; in vec4 vMat;
uniform vec3 uTrim,uBlade,uFlashCol; uniform float uFlash,uEdge;
void main(){
  if(vP.y<uClipY) discard;
  vec3 N=normalize(vN),alb=vCol; float metal=vMat.x,emis=vMat.y,gloss=metal*.8,ao=1.; int pat=int(vMat.z+.5);
  vec3 add=vec3(0);
  if(pat==1){
    float a=atan(vL.z,vL.x)*4.;
    float n=noise(vec2(a*2.,vP.y*1.1))*.7+noise(vec2(a*5.,vP.y*3.))*.3;
    alb*=.55+.9*floor(n*4.)/4.;
    float m=smoothstep(.45,.6,noise(vP.xz*2.+vP.y*.8)+max(0.,N.y)*.5-vP.y*.07);
    alb=mix(alb,vec3(.07,.15,.03),floor(m*3.)/3.);
    ao=.55+.45*smoothstep(-.1,1.,vP.y);
  } else if(pat==2){
    float n=fbm(vP.xz*2.6+vP.y*1.9); alb*=.72+.6*floor(n*5.)/5.;
    float m=smoothstep(.5,.62,noise(vP.xz*1.7+3.)*.55+N.y*.4);
    alb=mix(alb,vec3(.075,.16,.035),floor(m*3.)/3.);
    ao=.6+.4*smoothstep(-.1,.5,vP.y);
  } else if(pat==4){ alb=uTrim; }
  else if(pat==5){ add=uBlade; alb=mix(alb,uBlade*.5+.5,.35); }
  else if(pat==6){ add=vCol*emis*(.75+.25*sin(uTime*2.2+vP.x)); }
  else if(pat==3){ alb*=.8+.35*step(.5,fract(vL.x*9.))*step(.5,fract(vL.y*9.)); }
  vec3 c=shade(alb,N,vP,metal,gloss,0.,ao)+add+(pat==6?vec3(0):vCol*emis);
  c=mix(c,uFlashCol,uFlash);
  put(fogged(c,vP),N,uEdge);
}`;

export const depthFrag = /* glsl */ `precision highp float; out vec4 o; void main(){ o=vec4(1.); }`;

export const leafVert = /* glsl */ `
attribute vec4 iPos; attribute vec4 iNrm; attribute vec3 iCol;
uniform vec3 uBR,uBU; uniform float uTime;
varying vec3 vP,vN,vCol; varying vec2 vUv; varying float vH,vCy;
void main(){
  float r=iNrm.w*6.283; float c=cos(r),s=sin(r);
  vec2 q=mat2(c,s,-s,c)*position.xy*iPos.w;
  vec3 ctr=iPos.xyz;
  float g=sin(uTime*.9+ctr.x*.35+ctr.z*.2)*.5+.5;
  ctr.x+=sin(uTime*2.3+ctr.y*2.+ctr.z)*.05*(1.+g)+g*.12; ctr.y+=cos(uTime*2.+ctr.x*1.5)*.04;
  vP=ctr+uBR*q.x+uBU*q.y; vN=iNrm.xyz; vCol=iCol; vUv=uv; vH=iNrm.w; vCy=iPos.y;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;

export const leafFrag = /* glsl */ `
${COMMON}${FRAG_OUT}
in vec3 vP,vN,vCol; in vec2 vUv; in float vH,vCy; uniform sampler2D uLeaf;
void main(){
  if(vP.y<uClipY) discard;
  vec4 t=texture(uLeaf,vUv); if(t.a<.5) discard;
  // Open a dithered window when foliage would hide the hero.
  if(uClipY<-50.&&gl_FragCoord.z<uHeroPx.z){
    float d=length(gl_FragCoord.xy-uHeroPx.xy)/uRes.y;
    if(smoothstep(.13,.34,d)<bayer4(gl_FragCoord.xy)+.04) discard;
  }
  vec3 N=normalize(vN);
  vec3 alb=vCol*(.62+.6*floor((t.r*.6+vH*.5)*4.)/4.);
  float back=max(0.,dot(N,uSunDir)*.5+.5);
  vec3 c=shade(alb,N,vP,0.,.0,.22+back*.35,.45+.55*max(0.,N.y*.5+.5));
  put(fogged(c,vP),N,0.);
}`;
export const leafDepthFrag = /* glsl */ `precision highp float; in vec2 vUv; uniform sampler2D uLeaf; out vec4 o; void main(){ if(texture(uLeaf,vUv).a<.5) discard; o=vec4(1.); }`;

export const grassVert = /* glsl */ `
attribute vec4 iPos; attribute vec4 iDat; // xyz+height ; yaw, cut, seed, kind
uniform float uTime; uniform vec4 uPush[${MAX_PUSH}];
varying vec3 vP,vG; varying float vT,vS,vK;
void main(){
  float c=cos(iDat.x),s=sin(iDat.x); vec3 p=position; float t=p.y;
  float h=iPos.w*iDat.y; p.xz=mat2(c,s,-s,c)*p.xz*(.6+iPos.w); p.y*=h;
  vec3 b=iPos.xyz; float gust=smoothstep(.2,1.,sin(b.x*.35+b.z*.22-uTime*1.5)*.5+.5);
  vec2 off=vec2(.10+.32*gust,.05*sin(uTime*4.+b.x*3.+b.z*2.))*(1.+.4*sin(uTime*5.+iDat.z*20.));
  float sq=1.;
  for(int i=0;i<${MAX_PUSH};i++){ vec2 d=b.xz-uPush[i].xz; float r=uPush[i].w; float l=length(d);
    float f=max(0.,1.-l/r); f*=step(uPush[i].y,b.y+.9); off+=d/(l+.05)*f*1.5; sq-=f*.55; }
  p.xz+=off*t*t*h; p.y*=max(.25,sq);
  vP=b+p; vG=b; vT=t; vS=iDat.z; vK=iDat.w;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;
export const grassFrag = /* glsl */ `
${COMMON}${GRASSCOL}${FRAG_OUT}
in vec3 vP,vG; in float vT,vS,vK;
void main(){
  vec3 a=grassCol(vG.xz)*(.62+.35*vS);
  float t=floor(vT*4.+dith())/4.;
  a*=.7+1.1*t; a=mix(a,a*vec3(1.35,1.15,.7),t*vS);
  if(vK>.5&&vT>.72) a=vK<1.5?vec3(.75,.72,.62):vK<2.5?vec3(.62,.22,.75):vec3(.85,.52,.08);
  put(fogged(shade(a,vec3(0,1,0),vG+vec3(0,.12,0),0.,0.,t*.75,.75+.25*vT),vP),vec3(0,1,0),0.);
}`;

export const groundVert = /* glsl */ `
varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
export const groundFrag = /* glsl */ `
${COMMON}${GRASSCOL}${FRAG_OUT}
in vec3 vP,vN; uniform sampler2D uSplat,uRefl; uniform float uSplatSize,uWaterY;
vec3 vor(vec2 p){ vec2 n=floor(p),f=fract(p); float a=8.,b=8.; vec2 id=vec2(0);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); vec2 o=hash2(n+g)*.72+.14; vec2 r=g+o-f; float d=max(abs(r.x)*.9+abs(r.y)*.35,abs(r.y)*.95+abs(r.x)*.25);
    if(d<a){b=a;a=d;id=n+g;} else if(d<b) b=d; }
  return vec3(b-a,hash(id),hash(id+9.)); }
void main(){
  vec2 p=vP.xz; vec3 N=normalize(vN); float d=length(p);
  float wob=(fbm(p*.6)-.5)*5.;
  float path=1.-smoothstep(6.0,8.0,d+wob);
  float dz=dith();
  vec3 g=grassCol(p)*(.75+.5*floor(noise(p*7.)*3.)/3.);
  float dn=fbm(p*1.3+20.);
  vec3 dirt=mix(vec3(.105,.072,.042),vec3(.19,.135,.075),floor(dn*5.+dz)/5.);
  dirt=mix(dirt,vec3(.065,.105,.03),smoothstep(.5,.62,noise(p*.9+40.)+dz*.1)*.75);
  dirt*=.85+.3*step(.72,noise(p*11.));
  vec3 alb=mix(g,dirt,smoothstep(.35,.6,path+dz*.12));
  float gloss=0.,wet=1.-smoothstep(uWaterY+.0,uWaterY+.11,vP.y);
  // Weathered flagstones of the old ruin
  vec3 v=vor(p*.95+vec2(.3,.1)); float keep=smoothstep(.0,.35,1.0-d/6.2+(v.y-.5)*.9+(noise(p*.7)-.5)*.7);
  float ring=smoothstep(.35,.0,abs(d-3.6)); 
  if(keep>.2&&v.x>.07+.05*noise(p*6.)){
    float n=noise(p*5.+v.y*30.); vec3 st=mix(vec3(.10,.118,.13),vec3(.19,.19,.172),v.z)*(.8+.35*floor(n*4.)/4.);
    st=mix(st,vec3(.08,.15,.04),smoothstep(.55,.7,noise(p*1.4+11.)+.1*n));
    float bev=smoothstep(.07,.2,v.x); alb=st*(.72+.28*bev);
    N=normalize(N+vec3(v.y-.5,0.,v.z-.5)*.22); gloss=.12;
    float rune=step(.5,ring)*step(.62,noise(p*8.+v.y*9.))*step(.2,v.x);
    alb=mix(alb,vec3(.07,.10,.12),rune*.6);
  } else if(keep>.2){ alb*=.55; }
  alb*=mix(1.,.5,wet); gloss=max(gloss,wet*.75);
  float ao=.72+.28*smoothstep(uWaterY-.3,.1,vP.y);
  vec3 goo=vec3(0); float th=0.;
  vec2 su=p/uSplatSize+.5; float e=1./1024.;
  if(su.x>0.&&su.y>0.&&su.x<1.&&su.y<1.){
    vec4 s=texture(uSplat,su); th=s.a;
    if(th>.32){
      float gx=texture(uSplat,su+vec2(e*1.5,0)).a-texture(uSplat,su-vec2(e*1.5,0)).a;
      float gy=texture(uSplat,su+vec2(0,e*1.5)).a-texture(uSplat,su-vec2(0,e*1.5)).a;
      N=normalize(vec3(-gx*1.6,1.,-gy*1.6)); goo=s.rgb/max(s.a,.01);
      alb=goo*mix(.22,.46,smoothstep(.32,.9,th)); gloss=1.; wet=1.;
      if(th<.42) alb*=.55;
    }
  }
  vec3 c=shade(alb,N,vP,0.,gloss,0.,ao);
  if(th>.32) c+=goo*goo*.045;
  if(wet>.05){
    vec2 uv=gl_FragCoord.xy/uRes+N.xz*.05; vec4 r=texture(uRefl,uv);
    vec3 sky=envCol(reflect(-uView,N)); vec3 rc=sky*(1.-r.a)+r.rgb;
    c+=min(rc,vec3(2.))*(th>.32?.20:.16)*floor(wet*3.+.5+dz)/3.;
  }
  put(fogged(c,vP),N,th>.32?.0:.35);
}`;

export const waterFrag = /* glsl */ `
${COMMON}${FRAG_OUT}
in vec3 vP; uniform sampler2D uRefl,uHeight; uniform float uWaterY,uHSize;
void main(){
  vec2 p=vP.xz; vec2 hu=p/uHSize+.5; float dep=uWaterY-texture(uHeight,hu).r;
  if(dep<.004) discard;
  float t=uTime; vec2 n=vec2(0); float crest=0.;
  n+=vec2(noise(p*3.+t*vec2(.5,.3))-.5,noise(p*3.+40.-t*vec2(.3,.45))-.5)*.10*smoothstep(0.,.25,dep);
  for(int i=0;i<${MAX_RIPPLES};i++){ vec4 r=uRip[i]; if(r.w<=0.) continue; vec2 d=p-r.xy; float l=length(d)+.001;
    float rad=r.z*1.7; float x=(l-rad)*9.; float a=exp(-x*x*.22)*r.w*exp(-r.z*1.6); float w=sin(x*2.2)*a;
    n+=d/l*w*.55; crest=max(crest,a*step(.45,cos(x*1.6))*step(abs(x),1.6)); }
  vec3 N=normalize(vec3(-n.x,1.,-n.y)); float dz=dith();
  vec2 uv=gl_FragCoord.xy/uRes+vec2(n.x-n.y,n.x+n.y)*.09;
  vec4 r=texture(uRefl,uv);
  vec3 R=reflect(-uView,N); float cl=fbm(p*.5+t*.05);
  vec3 sky=mix(vec3(.055,.19,.27),vec3(.34,.44,.43),smoothstep(.50,.74,cl));
  vec3 rc=sky*(1.-r.a)+min(r.rgb,vec3(4.));
  float sh=shadowAt(vec3(p.x,uWaterY,p.y));
  vec3 deep=mix(vec3(.05,.13,.11),vec3(.012,.055,.065),smoothstep(0.,.45,dep));
  deep*=uAmbHi*2.2+uSunCol*sh*.45;
  float caus=pow(1.-abs(noise(p*3.4+t*.55)-noise(p*3.1-t*.5+9.)),14.); deep+=uSunCol*caus*sh*.05;
  float f=mix(.42,.78,pow(1.-max(dot(N,uView),0.),1.5));
  vec3 c=mix(deep,rc,f);
  vec3 H=normalize(uSunDir+uView); float sp=pow(max(dot(normalize(N+vec3(noise(p*9.+t)-.5,0.,noise(p*9.-t+5.)-.5)*.75),H),0.),42.);
  c+=uSunCol*step(.55+dz*.2,sp)*sh*1.4;
  float foam=step(dep,.022+.012*sin(t*1.6+noise(p*4.)*9.)); c=mix(c,vec3(.62,.78,.74)*(uAmbHi+uSunCol*sh*.35),foam*.55);
  c+=vec3(.55,.75,.75)*crest*(.35+sh*.8);
  for(int i=0;i<${MAX_LIGHTS};i++){ vec3 d=uLP[i].xyz-vec3(p.x,uWaterY,p.y); float q=max(0.,1.-dot(d,d)/(uLP[i].w*uLP[i].w)); c+=uLC[i]*q*q*.10; }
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
uniform vec3 uCol,uDeep,uCore; uniform float uFlash,uEyes,uAnger,uBlink,uPhase; uniform mat4 uInv;
void main(){
  if(vP.y<uClipY) discard;
  vec3 N=normalize(vN); float dz=dith(); float sh=shadowAt(vP+N*.06);
  float ndv=max(dot(N,uView),0.);
  vec3 rd=normalize((uInv*vec4(-uView,0.)).xyz);
  // light travelling through the gel gathers on the side facing away from the sun
  float thru=smoothstep(-.2,1.,dot(N,-uSunDir)*.65+.35*(1.-vL.y));
  float body=floor((ndv*.9+dz*.18)*5.+.5)/5.;
  vec3 c=mix(uCol*1.15,uDeep,body*.72);
  float k=floor(smoothstep(-.3,.9,dot(N,uSunDir))*4.+.5+dz*.7)/4.;
  vec3 lit=mix(uAmbLo,uAmbHi,N.y*.5+.5)*1.5+uSunCol*(k*.42+floor(thru*4.+dz)/4.*.42)*(.25+.75*sh);
  for(int i=0;i<${MAX_LIGHTS};i++){ vec3 d=uLP[i].xyz-vP; float q=max(0.,1.-dot(d,d)/(uLP[i].w*uLP[i].w)); lit+=uLC[i]*q*q*(.55+.45*dot(N,normalize(d))); }
  c*=min(lit,vec3(3.4));
  if(vCut>.5){
    float r=length(vL-vec3(0.,.42,0.)); float rings=step(.5,fract(r*5.-uTime*.4));
    c=mix(uCol*1.25,uCore,step(r,.34))*(lit*.7+.25)*(.85+.3*rings);
    c+=uCol*step(.8,noise(vL.xz*9.+vL.y*7.))*.5; c+=uCol*.12;
  } else {
    // core and bubbles, ray traced through the gel
    vec3 o=vL-vec3(0.,.42,0.); float b=dot(o,rd); float h=b*b-dot(o,o)+.10;
    if(h>0.){ float z=-b-sqrt(h); vec3 n=normalize(o+rd*z); float e=.55+.45*dot(n,normalize(vec3(-.6,.7,.3))); c=mix(c,uCore*(lit*.45+.3)*floor(e*4.+dz)/3.,.5); }
    for(int i=0;i<4;i++){ float f=float(i); vec3 q=vec3(sin(f*2.4+uPhase)*.5,fract(uTime*(.16+f*.05)+f*.27+uPhase)*.85,cos(f*3.1+uPhase)*.45);
      vec3 u=vL-q; float bb=dot(u,rd); float hh=bb*bb-dot(u,u)+.0075; if(hh>0.) c+=uCol*(hh<.003?.5:.12); }
    if(uEyes>.5){
      vec2 e=vec2(abs(vL.x)-.27,(vL.y-.56)/(1.25-uAnger*.3)); e.y+=uAnger*(abs(vL.x)-.27)*-.8;
      float ed=length(e*vec2(1.,uBlink));
      if(vL.z>0.&&ed<.155){ c=vec3(.012,.02,.03); if(length(e-vec2(vL.x>0.?-.045:.045,.055))<.045) c=vec3(1.3); if(uAnger>.5&&ed<.07) c=vec3(2.6,.35,.1); }
      float m=abs(vL.y-.33+vL.x*vL.x*(uAnger>.5?.9:-.9)); if(vL.z>0.&&abs(vL.x)<.13&&m<.035) c=vec3(.012,.02,.03);
    }
  }
  float rim=pow(1.-ndv,2.2); c+=uCol*floor(rim*3.+dz)/3.*(uAmbHi*1.6+uSunCol*.28*sh);
  vec3 H=normalize(uSunDir+uView); float s=pow(max(dot(N,H),0.),34.);
  c+=uSunCol*step(.45+dz*.2,s)*(.35+.65*sh);
  vec3 R=reflect(-uView,N); c+=envCol(R)*.13; c+=uCol*.05;
  c=mix(c,uCol*1.5+vec3(.35,.34,.28),uFlash*.7);
  put(fogged(c,vP),N,.8);
}`;

export const fxVert = /* glsl */ `
attribute vec4 iPos; attribute vec4 iCol; attribute vec4 iDat; // xyz,size ; rgb,alpha ; rot,stretch,shape,additive
uniform vec3 uBR,uBU; varying vec2 vUv; varying vec4 vC; varying float vS,vA;
void main(){
  float c=cos(iDat.x),s=sin(iDat.x); vec2 q=position.xy*iPos.w; q.x*=iDat.y; q=mat2(c,s,-s,c)*q;
  vec3 p=iPos.xyz+uBR*q.x+uBU*q.y; vUv=position.xy*2.; vC=iCol; vS=iDat.z; vA=iDat.w;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
export const FXCOMMON = /* glsl */ `
precision highp float; uniform highp sampler2D uDepth; uniform float uFxDepth,uTime,uClipY; uniform vec2 uRes,uPix; out vec4 o;
${NOISE}
void depthCut(float bias){ if(uFxDepth>.5&&gl_FragCoord.z>texture(uDepth,gl_FragCoord.xy/uRes).r+bias) discard; }
`;
export const fxFrag = /* glsl */ `
${FXCOMMON}
in vec2 vUv; in vec4 vC; in float vS,vA;
void main(){
  depthCut(.0008); float r=length(vUv),a=1.; float d=bayer4(gl_FragCoord.xy+uPix);
  if(vS<.5){ a=max(0.,1.-r); a*=a; a=floor(a*6.+d)/6.; }
  else if(vS<1.5) a=1.;
  else if(vS<2.5){ vec2 q=sqrt(abs(vUv)); a=step(q.x+q.y,1.); }
  else if(vS<3.5){ vec2 q=abs(vUv); a=step(q.x+q.y*q.y*1.6,.8)*step(q.y,.75); }
  else if(vS<4.5){ a=step(r,1.)*step(.72,r); }
  else { float n=noise(vUv*2.+vC.a*4.+iq(vUv)); a=step(d*.7+.1,(1.-r)*(.6+n)); }
  a*=vC.a; if(a<.02) discard; o=vec4(vC.rgb*a,a*(1.-vA));
}`.replace('+iq(vUv)', '');

export const ribbonVert = /* glsl */ `
attribute vec2 aT; varying vec2 vT; varying vec3 vP; void main(){ vT=aT; vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
export const ribbonFrag = /* glsl */ `
${FXCOMMON}
in vec2 vT; in vec3 vP; uniform vec3 uCol; uniform float uPow;
void main(){
  depthCut(.001); float age=vT.x,v=vT.y; if(age>=1.) discard;
  float d=bayer4(gl_FragCoord.xy+uPix)-.47;
  float str=noise(vec2(v*13.,age*2.))*.6+.4;
  float a=pow(1.-age,1.6)*smoothstep(.0,.9,v)*str; float edge=smoothstep(.80,.96,v)*pow(1.-age,.8);
  a=floor((a*1.1+edge)*6.+d)/6.; if(a<=0.) discard; a=min(a,1.4);
  vec3 c=mix(uCol,vec3(1.25),smoothstep(.85,1.35,a)); o=vec4(c*a*uPow,a*.45);
}`;

export const discVert = /* glsl */ `
varying vec2 vUv; varying vec3 vP; void main(){ vUv=position.xz; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
/** Flat ground effects: 0 shockwave, 1 cracks, 2 telegraph, 3 rune circle */
export const discFrag = /* glsl */ `
${FXCOMMON}
in vec2 vUv; in vec3 vP; uniform vec3 uCol; uniform float uK,uKind,uSeed;
void main(){
  depthCut(.0035); float r=length(vUv); if(r>1.) discard; float d=bayer4(gl_FragCoord.xy+uPix)-.47; float an=atan(vUv.y,vUv.x); float a=0.; vec3 c=uCol;
  if(uKind<.5){ float e=1.-pow(1.-uK,2.4); float w=.26*(1.-uK)+.02; float n=noise(vec2(an*5.,uSeed+uK*3.)); a=smoothstep(w,0.,abs(r-e*.92-(n-.5)*.06))*(1.-uK); a+=step(r,e)*.18*(1.-uK); a=floor(a*5.+.5+d)/5.; }
  else if(uKind<1.5){ float n=9.; float ca=an+(noise(vec2(r*7.,uSeed))-.5)*1.1; float s=abs(fract(ca/6.2832*n+hash(vec2(floor(ca/6.2832*n),uSeed))*.4)-.5); float w=(1.-r)*.10*smoothstep(0.,.1,uK); a=step(s*r,w*r+.008*(1.-r)); a*=step(r,.35+.6*hash(vec2(floor(ca/6.2832*n),uSeed+3.))); float h=1.-smoothstep(.1,.9,uK); c=mix(vec3(.02,.015,.01),uCol*(1.5+2.*(1.-r)),h); o=vec4(c*a,a*(1.-smoothstep(.75,1.,uK))*(1.-h*.4)); if(a<.5) discard; o.rgb*=(1.-smoothstep(.75,1.,uK)); return; }
  else if(uKind<2.5){ a=step(.93,r)*.9+step(r,uK)*.32*step(.4,fract((vUv.x+vUv.y)*7.-uTime)); }
  else { float ring=step(abs(r-.9),.03)+step(abs(r-.72),.018); float g=step(abs(r-.81),.05)*step(.5,noise(vec2(an*9.+uTime*.5,2.)));a=(ring+g)*uK; }
  if(a<=.01) discard; o=vec4(c*a,a*.15);
}`;
export const beamFrag = /* glsl */ `
${FXCOMMON}
in vec2 vUv; in vec3 vP; uniform vec3 uCol; uniform float uK;
void main(){ depthCut(.0005); float x=abs(vUv.x),y=vUv.y; float d=bayer4(gl_FragCoord.xy+uPix)-.47; float a=pow(max(0.,1.-x),2.)*pow(1.-y,1.3)*(.75+.25*sin(uTime*3.+y*9.)); a+=step(x,.16)*(1.-y)*.7; a=floor(a*6.*uK+.5+d)/6.; if(a<=0.) discard; o=vec4(uCol*a,a*.1); }`;
export const beamVert = /* glsl */ `
uniform vec3 uBR; varying vec2 vUv; varying vec3 vP; void main(){ vUv=vec2(position.x*2.,position.y); vec3 c=modelMatrix[3].xyz; vec3 s=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),1.); vP=c+uBR*position.x*s.x+vec3(0,position.y*s.y,0); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
