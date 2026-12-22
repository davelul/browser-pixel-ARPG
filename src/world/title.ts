import * as THREE from 'three';
import { FRAG_OUT, COMMON } from '../engine/shaders';
import { G, LAYER, WATER_Y } from '../engine/globals';
import { solidMat } from '../engine/materials';
import { PITCH, type Pipeline } from '../engine/pipeline';
import { clamp, damp, lerp, merge, part, PAT, rnd, roughen, seeded, smooth } from '../engine/util';
import { Enemy, ENEMIES, type Arena, type Brain } from '../entities/enemy';
import type { Cls, Gear } from '../entities/gear';
import { HeroModel } from '../entities/heromodel';
import { SHAPE, type Fx } from '../fx/fx';
import { HEROES } from '../ui/classes';
import { castAndReflect, V, type Kit } from './kit';
import type { MapDef } from './maps';
import { heightAt } from './terrain';

/**
 * The title screen: two heroes by a campfire, a dark lake, northern lights and paper lanterns.
 * The camera looks straight along -z at a low angle, so +x is right and -z is further away.
 */
const FIRE = V(3.7, 0, 1.9),
  SKY_Z = -31,
  LOW = 0.18;

export const TITLE_MAP: MapDef = {
  id: 'title',
  name: 'Tjernet',
  sub: '',
  story: '',
  boss: '',
  bossName: '',
  bossSub: '',
  hint: '',
  lvl: 1,
  foes: [],
  colour: '#7df0b0',
  terrain: {
    seed: 11,
    arena: 13,
    rough: 1.1,
    rise: 0.35,
    drop: -18,
    sheet: 40,
    basins: [
      [1, -7.2, 21, 6.9, 0.6, 0],
      [-6.5, -2.2, 6, 3.6, 0.4, 0.2],
      [10.5, -2.4, 5, 3.2, 0.4, -0.2],
    ],
  },
  grass: 15000,
  ambient: 'title',
  look: {
    sun: [0.52, 0.6, -0.72],
    sunCol: [0.7, 1.0, 1.4],
    hi: [0.09, 0.17, 0.28],
    lo: [0.03, 0.05, 0.1],
    fog: [0.002, 0.02, 0.034],
    fogR: [8.5, 20, 0.66],
    sky: ['#0a2030', '#1d5a58'],
    env: ['#050d1a', '#5f93a8'],
    grass: ['#173626', '#2c5a30', '#3f6234'],
    dirt: ['#3a332e', '#51473b'],
    stone: ['#4c545c', '#6a7078'],
    moss: '#35583a',
    water: ['#24505a', '#0a2434'],
    ground: 0,
    fluid: 0,
    wet: 0,
    moist: 1,
    glow: [0, 0, 0],
    grade: { shaft: [0.006, 0.013, 0.018], lo: [0.84, 0.98, 1.2], hi: [1.06, 1.0, 0.94], exp: 1.2, sat: 1.22, vig: 0.4 },
    heroLight: 0,
    flowers: ['#cfe4ea', '#8a9af0', '#f0c86a'],
    flowerGlow: 0.1,
    canopy: 0,
  },
  build(k) {
    const pine = ['#1c4a3a', '#17403a', '#235440', '#1a3c40'],
      leafy = ['#24553a', '#2c6440', '#1f4c44'];
    // Far shore: small trees read as distant ones. The gap in the middle lets the sky through.
    for (let i = 0; i < 44; i++) {
      const x = -23 + i * 1.07 + k.rnd(-0.4, 0.4),
        gap = smooth(2.2, 6.5, Math.abs(x - 2.2)),
        z = k.rnd(-17.6, -14.9);
      if (gap < 0.12) {
        if (k.R() < 0.7) k.bush(x, z, k.pick(leafy), 0.4);
        continue;
      }
      spruce(k, x, z, (1.5 + k.R() * 1.7) * (0.45 + gap * 0.65), k.pick(pine));
    }
    for (let i = 0; i < 24; i++) k.bush(k.rnd(-20, 20), k.rnd(-15.2, -14.2), k.pick(leafy), k.rnd(0.3, 0.6));
    // Both flanks step towards the viewer and frame the water
    for (const [x, z, s] of [
      [-14.5, -7, 3.8],
      [-12.6, -4.2, 4.6],
      [-16, -2, 5.6],
      [15.5, -8, 3.9],
      [13.6, -5.4, 4.5],
      [17, -3.4, 5.8],
      [12.9, -1.2, 5.2],
      [18, 1, 6.4],
    ])
      spruce(k, x, z, s, k.pick(pine));
    k.tree(-10.8, 1.2, 1.15, leafy, 0);
    k.tree(11.4, 2.2, 1.1, leafy, 0);
    k.tree(-14, 4.5, 1.25, leafy, 0);
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1,
        x = s > 0 ? k.rnd(8.4, 15) : k.rnd(-15, -8.2);
      k.bush(x, k.rnd(0.6, 4.5), k.pick(leafy), k.rnd(0.4, 0.85));
    }
    for (let i = 0; i < 70; i++) {
      const x = k.rnd(-15, 15),
        z = k.rnd(3.8, 12);
      k.fern(x, z, k.pick(['#123a28', '#1a4429', '#12332e']), k.rnd(0.8, 1.5));
    }
    // Reeds along the near waterline
    for (let i = 0; i < 90; i++) {
      const x = k.rnd(-13, 13),
        z = k.rnd(-1.6, 1.4),
        h = heightAt(x, z);
      if (h > WATER_Y + 0.08 || h < WATER_Y - 0.3 || Math.abs(x - 3) < 3) continue;
      reed(k, x, z);
    }
    for (const [x, z, s] of [
      [-2.6, 0.4, 0.42],
      [-3.3, 0.1, 0.28],
      [6.9, -0.3, 0.5],
      [7.7, 0.1, 0.32],
      [-7.6, -5.4, 0.6],
      [-6.9, -5.2, 0.3],
      [9.2, -8.4, 0.7],
    ])
      k.rock(x, z, s);
    // A ruin on the point, older than the town
    k.pillar(8.4, 0.9, 2.7, 0.05);
    k.pillar(9.9, 0.2, 1.3, -0.08);
    k.pillar(-9.2, -0.6, 1.8, 0.07);
    camp(k);
    pier(k, -4.6, 1.5);
    k.shroom(8.0, 2.7, '#35e0c8', [0.16, 1.1, 0.9], 5, 0.4);
    k.shroom(-8.3, 2.4, '#7a6cff', [0.4, 0.4, 1.5], 5, 0.4);
  },
};

function spruce(k: Kit, x: number, z: number, h: number, col: string) {
  const g = [part(new THREE.CylinderGeometry(0.03 * h, 0.05 * h, h * 0.5, 6).translate(0, h * 0.2, 0), '#30261f', { pat: PAT.BARK })],
    n = 8;
  for (let i = 0; i < n; i++) {
    const t = i / n,
      r = h * 0.23 * (1 - t * 0.8),
      c = new THREE.ConeGeometry(r * 1.12, h * 0.27, 14, 2, true),
      p = c.attributes.position;
    // Ragged, drooping skirts
    for (let j = 0; j < p.count; j++) {
      const a = Math.atan2(p.getZ(j), p.getX(j)),
        low = p.getY(j) < -0.1 * h ? 1 : p.getY(j) < 0.1 * h ? 0.35 : 0,
        tooth = j % 2 ? 1 : -1,
        q = 1 + low * (0.2 * tooth + 0.12 * Math.sin(a * 2 + i * 2.4));
      p.setX(j, p.getX(j) * q);
      p.setZ(j, p.getZ(j) * q);
      p.setY(j, p.getY(j) - low * tooth * 0.035 * h);
    }
    g.push(part(c.translate(0, h * (0.24 + t * 0.7), 0), i > 5 ? '#2f6a55' : col, { flat: true, wind: 0.2 + t * 0.7 }));
  }
  k.add(merge(g), x, z, { ry: k.R() * 6, rz: k.rnd(-0.03, 0.03) });
}
function reed(k: Kit, x: number, z: number) {
  const g: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const h = k.rnd(0.5, 1.15),
      a = k.R() * 6.28,
      q = new THREE.CylinderGeometry(0.008, 0.018, h, 4).translate(0, h / 2, 0).rotateZ(k.rnd(-0.16, 0.16));
    g.push(part(q.translate(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12), '#4d6a3c', { wind: 0.8 }));
    if (i < 2)
      g.push(
        part(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 6).translate(Math.cos(a) * 0.12, h, Math.sin(a) * 0.12), '#4a2f1e', {
          wind: 0.8,
        }),
      );
  }
  k.add(merge(g), x, z, { y: -0.04 });
}
/** Places by the fire, seen from it. The first is for the chosen hero: two sit, the others stand watch behind them. */
const SEATS: { x: number; z: number; f: number; stand?: boolean }[] = [
  { x: -1.42, z: -0.32, f: 0.85 },
  { x: 1.5, z: -0.32, f: -0.85 },
  { x: -2.45, z: -1.25, f: 0.75, stand: true },
  { x: 2.4, z: -1.35, f: -0.7, stand: true },
];
function camp(k: Kit) {
  const { x, z } = FIRE,
    log = (len: number, r: number, col = '#5b412c') =>
      part(roughen(new THREE.CylinderGeometry(r * 0.94, r, len, 10, 4), 0.18, 3, k.R() * 40).rotateZ(Math.PI / 2), col, { pat: PAT.BARK });
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * 6.283;
    k.rock(x + Math.cos(a) * 0.62, z + Math.sin(a) * 0.5, k.rnd(0.1, 0.16), false, '#5a5f66');
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.3;
    k.add(
      part(new THREE.CylinderGeometry(0.045, 0.07, 0.72, 7), i % 2 ? '#2a1c14' : '#3b281b', { pat: PAT.BARK }),
      x + Math.cos(a) * 0.15,
      z + Math.sin(a) * 0.13,
      {
        y: 0.24,
        rz: Math.cos(a) * 0.72,
        rx: -Math.sin(a) * 0.72,
      },
    );
  }
  // embers glow under the logs
  k.add(part(new THREE.CylinderGeometry(0.3, 0.36, 0.06, 10), '#ff6a1c', { emis: 1.7 }), x, z, { y: 0.03 });
  k.add(log(1.7, 0.2), x - 1.45, z - 0.35, { y: 0.17, ry: 1.0 });
  k.add(log(1.8, 0.21), x + 1.5, z - 0.3, { y: 0.18, ry: -1.05 });
  // pack, bedroll and a cooking pot
  k.add(
    merge([
      part(new THREE.BoxGeometry(0.46, 0.5, 0.3).translate(0, 0.26, 0), '#6a4a2c', { pat: PAT.CLOTH }),
      part(new THREE.BoxGeometry(0.5, 0.2, 0.34).translate(0, 0.5, 0), '#7d5a36', { pat: PAT.CLOTH }),
      part(new THREE.CylinderGeometry(0.12, 0.12, 0.62, 10).rotateZ(Math.PI / 2).translate(0, 0.68, 0), '#7a2c34', { pat: PAT.CLOTH }),
    ]),
    x + 2.5,
    z - 0.5,
    { ry: -0.4 },
  );
  const iron = { metal: 0.6 };
  k.add(
    merge([
      part(new THREE.SphereGeometry(0.17, 12, 8, 0, 6.3, 0.9, 2.2), '#30333b', iron),
      part(new THREE.TorusGeometry(0.145, 0.018, 5, 14).rotateX(Math.PI / 2).translate(0, 0.105, 0), '#454a55', iron),
    ]),
    x + 0.95,
    z + 0.55,
    { y: 0.13 },
  );
}
function pier(k: Kit, x: number, z: number) {
  const g: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 20; i++)
    g.push(
      part(
        new THREE.BoxGeometry(1.15 + k.rnd(-0.06, 0.06), 0.06, 0.24)
          .rotateY(k.rnd(-0.03, 0.03))
          .translate(k.rnd(-0.03, 0.03), 0.34, -i * 0.27),
        '#6b5238',
        {
          pat: PAT.PLANK,
        },
      ),
    );
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1])
      g.push(
        part(new THREE.CylinderGeometry(0.065, 0.075, 1.3, 7).translate(s * 0.54, 0.02, -0.4 - i * 1.25), '#4b3826', { pat: PAT.BARK }),
      );
  // Built level from its own origin, so it ignores the slope of the lake bed
  k.raw(
    merge(g)
      .rotateY(0.95)
      .translate(x, WATER_Y - 0.08, z),
    x,
    z,
  );
  k.lanternPost(x + 0.95, z + 0.15, [2.3, 1.35, 0.5], 2.2);
}

// ------------------------------------------------------------------ sky
const SKY_VS = `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const SKY_FS = /* glsl */ `${COMMON}${FRAG_OUT}
in vec3 vP; uniform sampler2D uCity; uniform vec4 uStar; uniform vec2 uPan; uniform float uBeat;
float ridge(float x,float s,float a){ return (abs(noise(vec2(x*.23+s,s))-.5)*-2.+1.)*a+noise(vec2(x*.9+s,3.))*a*.3+noise(vec2(x*3.1,s))*a*.07; }
void main(){
  if(vP.y<uClipY) discard;
  float t=uTime; vec2 p=vP.xy; float h=p.y;
  // Night gradient
  float g=clamp((h+1.)/11.,0.,1.);
  vec3 c=mix(vec3(.030,.105,.150),vec3(.012,.028,.082),smoothstep(0.,.45,g)); c=mix(c,vec3(.006,.010,.040),smoothstep(.4,1.,g));
  // Milky Way and stars on a fixed grid
  vec2 q=p-uPan*.1; float band=exp(-pow((q.y-6.-q.x*.42)*.32,2.)); float mw=fbm(q*.55+3.)*fbm(q*1.7+9.);
  c+=vec3(.030,.034,.075)*band*mw*3.5;
  for(int i=0;i<2;i++){ float sc=i==0?4.2:8.5; vec2 id=floor(q*sc),f=(fract(q*sc)-.5)/sc; float r=hash(id+float(i)*31.);
    if(r>(i==0?.955:.93-band*.05)){ vec2 o=(hash2(id+7.)-.5)/sc*.6; vec2 d=abs(f-o)*uPPM; float tw=.45+.55*sin(t*(1.+r*3.)+r*90.); float big=i==0?1.:0.;
      float s=smoothstep(1.7,.5,length(d)); s+=big*step(.985,r)*smoothstep(1.1,.2,min(d.x,d.y))*smoothstep(7.,0.,max(d.x,d.y))*tw*.8;
      c+=mix(vec3(.62,.78,1.15),vec3(1.2,.92,.66),step(.6,fract(r*37.)))*s*tw*(big>.5?1.05:.42)*smoothstep(-.5,2.5,h); } }
  // Shooting star
  if(uStar.w>0.){ vec2 d=p-uStar.xy; vec2 a=normalize(vec2(-1.,.42)); float l=dot(d,a),w=abs(d.x*a.y-d.y*a.x)*uPPM; c+=vec3(1.3,1.5,1.7)*smoothstep(1.6,.4,w)*step(0.,l)*max(0.,1.-l/uStar.z)*uStar.w; }
  // Moon with a halo
  vec2 mo=p-vec2(9.6,5.6)-uPan*.14; float ml=length(mo);
  c+=vec3(.07,.11,.16)*exp(-ml*.62)*1.8;
  if(ml<.86){ float cr=smoothstep(.45,.62,noise(mo*3.1+4.))*.26+step(length(mo-vec2(.24,.2)),.16)*.13+step(length(mo+vec2(.3,.06)),.11)*.12; float lm=.8+.2*dot(mo,vec2(-.5,.7)); c=vec3(1.30,1.36,1.28)*(lm-cr); }
  // Northern lights: three curtains, each a bright hem with rays streaming up from it
  vec3 au=vec3(0);
  for(int i=0;i<3;i++){ float k=float(i),x=p.x-uPan.x*(.16+k*.04);
    float fold=sin(x*.33+t*.10+k*2.1)*.75+sin(x*.81-t*.16+k*4.)*.32+(noise(vec2(x*.5+t*.06,k*9.))-.5)*1.3;
    float hem=1.7+k*1.6+fold+x*(.05-.05*k); float u=h-hem;
    float ray=noise(vec2(x*3.4+fold*3.2+t*.22,k*5.+t*.10))*.62+noise(vec2(x*8.5+fold*5.-t*.34,k*3.))*.38; ray=.22+1.25*ray*ray;
    float env=smoothstep(.10,.50,noise(vec2(x*.11-t*.030+k*7.,t*.045+k*3.)));
    float a=smoothstep(-.16,.10,u)*exp(-max(u,0.)*(.50+k*.10)/(.45+ray*.6))*ray*env;
    vec3 ac=mix(vec3(.10,1.15,.56),vec3(.12,.62,.95),smoothstep(.4,2.0,u)); ac=mix(ac,vec3(.62,.20,.92),smoothstep(1.5,3.8,u));
    ac=mix(ac,vec3(.95,.35,.62),smoothstep(.12,-.12,u)*.55); au+=ac*a*(1.-k*.17); }
  float al=dot(au,vec3(.33)); al=(al+.001)/(al+.001); c+=au*al*(.82+.16*uBeat);
  // Mountains, each ridge a little closer and a little darker
  for(int i=0;i<3;i++){ float k=float(i),x=p.x-uPan.x*(.34-.1*k)+k*13.; float r=ridge(x,3.+k*7.,2.7-k*.62)-1.15-k*.42;
    // The nearest ridge carries a forest
    if(i==2){ float tx=x*3.6,ti=floor(tx); float th=.16+.34*hash(vec2(ti,4.)); r+=th*(1.-abs(fract(tx)-.5)*2.)-.25+.18*step(.5,fract((h-r)*9.))*.12; float ux=x*2.1+.4; r=max(r,ridge(x,17.,1.46)-2.05+(.2+.5*hash(vec2(floor(ux),8.)))*(1.-abs(fract(ux)-.5)*3.4)); }
    if(h<r){ float dp=r-h; float fx=x+dp*.42+(noise(vec2(x*1.1,h*2.6+k*5.))-.5)*.75; float lit=step(ridge(fx+.3,3.+k*7.,2.7-k*.62),ridge(fx,3.+k*7.,2.7-k*.62)); if(i==2) lit=0.;
      vec3 m=mix(vec3(.040,.088,.140),vec3(.008,.030,.044),k*.5);
      float snow=step(dp+.5*abs(noise(vec2(x*3.1+h*1.3,h*2.2))-.5),(.18+.42*smoothstep(-.2,1.7,r)+.22*noise(vec2(x*5.,h*1.5)))*(1.-k*.45))*step(-.2+k*.5,h)*step(k,1.5); m=mix(m,vec3(.17,.28,.40)*(lit*.62+.38),snow);
      m+=vec3(.022,.040,.050)*lit*step(.45,noise(vec2(x*5.,h*4.))); m=mix(m,vec3(.018,.066,.090),smoothstep(1.2,-1.1,h)*(i==2?.3:.7)); c=m+au*.03; }
    // Lyktheim sits on the shoulder of the middle ridge
    if(i==1){ vec2 cu=(p-vec2(.35,-1.02)-vec2(uPan.x*.22,0.))/vec2(5.0,2.5); if(cu.x>0.&&cu.x<1.&&cu.y>0.&&cu.y<1.){ vec4 b=texture(uCity,cu); if(b.a>.5){ float w=step(.5,b.r); float fl=.8+.2*sin(t*2.+hash(floor(cu*vec2(120.,60.)))*40.); c=w>.5?vec3(1.9,1.02,.34)*fl*(b.g+.35):vec3(.020,.040,.062)+b.b*.05; } }
      vec2 gl=(p-vec2(2.85,-.45)-vec2(uPan.x*.22,0.))*vec2(.5,1.); c+=vec3(.20,.105,.035)*exp(-dot(gl,gl)*1.6); } }
  // Mist where the mountains meet the forest
  float mi=smoothstep(.9,-1.3,h)*(.55+.45*fbm(vec2(p.x*.3-t*.05,h*1.4))); c=mix(c,vec3(.024,.080,.105),mi*.62);
  put(c,vec3(0,1,0),0.);
}`;

/** The skyline of Lyktheim, drawn once. Red marks a lit window, blue the moonlit edges. */
function cityTex() {
  const c = document.createElement('canvas');
  // Drawn on a grid of 120 by 60, eight pixels to each step
  c.width = 960;
  c.height = 480;
  const x = c.getContext('2d')!,
    R = seeded(91),
    H = 60,
    dark = (e = 0) => `rgb(0,0,${e})`,
    tower = (l: number, w: number, h: number, roof: number, base: number) => {
      const t = H - base - h;
      x.fillStyle = dark();
      x.fillRect(l, t, w, h + base);
      x.fillStyle = dark(130);
      x.fillRect(l + w - 1, t, 1, h);
      // A pointed roof with a slight flare, moonlit on the right
      const m = l + w / 2,
        k = w / 2 + 1;
      for (const [col, a] of [
        [dark(170), m],
        [dark(), m - 0.7],
      ] as const) {
        x.fillStyle = col;
        x.beginPath();
        x.moveTo(m, t - roof - 0.6);
        x.quadraticCurveTo(m - k * 0.42, t - roof * 0.35, m - k, t + 0.05);
        x.lineTo(a + k, t + 0.05);
        x.quadraticCurveTo(a + k * 0.42, t - roof * 0.35, m, t - roof - 0.6);
        x.fill();
      }
      for (let i = t + 3; i < H - base - 1; i += 3)
        for (let j = l + 1; j < l + w - 1; j += 2)
          if (R() < 0.42) {
            x.fillStyle = `rgb(255,${Math.floor(90 + R() * 165)},0)`;
            x.beginPath();
            x.roundRect(j + 0.1, i, 0.8, R() < 0.4 ? 1.7 : 1, [0.4, 0.4, 0, 0]);
            x.fill();
          }
    };
  x.scale(8, 8);
  x.fillStyle = dark();
  x.beginPath();
  x.moveTo(0, H);
  x.quadraticCurveTo(26, 50, 60, 42);
  x.quadraticCurveTo(94, 50, 120, H);
  x.fill();
  for (let i = 0; i < 24; i++) {
    const l = 10 + i * 4 + Math.floor(R() * 3),
      up = 16 * (1 - Math.abs(l - 60) / 60);
    tower(l, 5 + Math.floor(R() * 4), 4 + Math.floor(R() * 7), 3 + Math.floor(R() * 4), Math.floor(up));
  }
  tower(44, 6, 18, 9, 14);
  tower(56, 9, 25, 13, 15);
  tower(70, 6, 15, 8, 13);
  // The great lamp that keeps the dark away
  x.fillStyle = 'rgb(255,255,0)';
  x.fillRect(59, 11, 3, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

const lanternGeo = () =>
  merge([
    part(new THREE.CylinderGeometry(0.17, 0.12, 0.4, 8, 1, true), '#ff9a3c', { emis: 1.5 }),
    part(new THREE.CylinderGeometry(0.1, 0.17, 0.07, 8).translate(0, 0.23, 0), '#ffb75e', { emis: 1.0 }),
    part(new THREE.CylinderGeometry(0.125, 0.115, 0.05, 8).translate(0, -0.2, 0), '#7a3a18', { emis: 0.5 }),
  ]);
const eyesGeo = (col: string) =>
  merge([-0.09, 0.09].map((x) => part(new THREE.BoxGeometry(0.065, 0.1, 0.03).translate(x, 0, 0), col, { emis: 2.4 })));

interface Lantern {
  m: THREE.Mesh;
  t: number;
  life: number;
  x: number;
  z: number;
  v: number;
  s: number;
}
export type View = 'intro' | 'menu' | 'panel' | 'pick' | 'leave';

export class TitleScene {
  group = new THREE.Group();
  view: View = 'intro';
  private sky: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private lanterns: Lantern[] = [];
  private eyes: { m: THREE.Mesh; t: number; on: boolean }[] = [];
  private boat: THREE.Mesh;
  private heroes: { cls: Cls; key: string; m: HeroModel; p: THREE.Vector3; f: number; stand: boolean }[] = [];
  private slimes: Enemy[] = [];
  private stub: Arena;
  private t = 0;
  private clock = 0;
  private starT = 5;
  private star = new THREE.Vector4();
  private fishT = 3;
  private fresh = true;
  private at = { x: 0, y: 0, zoom: 1, pitch: LOW };
  private look = new THREE.Vector2();
  /** Pointer position from -1 to 1, for a hint of depth. */
  aim = new THREE.Vector2();

  constructor(
    scene: THREE.Scene,
    private fx: Fx,
    private gear: (c: Cls) => { gear: Gear; key: string },
    private mobile: boolean,
  ) {
    const mat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: SKY_VS,
      fragmentShader: SKY_FS,
      uniforms: {
        ...(G as unknown as Record<string, THREE.IUniform>),
        uCity: { value: cityTex() },
        uStar: { value: this.star },
        uPan: { value: new THREE.Vector2() },
        uBeat: { value: 0 },
      },
    });
    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(90, 50).translate(0, 18, SKY_Z), mat);
    this.sky.layers.set(LAYER.REFLECT);
    this.sky.frustumCulled = false;
    this.group.add(this.sky);
    const lg = lanternGeo(),
      lm = solidMat();
    for (let i = 0; i < 9; i++) {
      const m = castAndReflect(new THREE.Mesh(lg, lm));
      m.castShadow = false;
      m.layers.disable(LAYER.SHADOW);
      const l: Lantern = { m, t: 0, life: 1, x: 0, z: 0, v: 0, s: 1 };
      this.launch(l);
      l.t = rnd(l.life);
      this.lanterns.push(l);
      this.group.add(m);
    }
    for (const [x, y, z, c, s] of [
      [-8.7, 0.62, 1.7, '#ffe27a', 1],
      [9.0, 0.55, 3.3, '#9dff7a', 1],
      [-6.6, 0.42, -14.2, '#ffe27a', 0.6],
      [10.4, 0.5, -14.1, '#ff8a6a', 0.6],
      [-10.4, 1.0, 3.3, '#ff8a6a', 1.1],
    ] as [number, number, number, string, number][]) {
      const m = new THREE.Mesh(eyesGeo(c), solidMat());
      m.position.set(x, Math.max(heightAt(x, z), WATER_Y) + y, z);
      m.scale.setScalar(s);
      m.layers.set(LAYER.MAIN);
      m.visible = false;
      this.group.add(m);
      this.eyes.push({ m, t: rnd(1, 7), on: false });
    }
    this.boat = castAndReflect(new THREE.Mesh(boatGeo(), solidMat()));
    this.group.add(this.boat);
    this.stub = {
      n: 1,
      tier: 0,
      heroes: [],
      enemies: [],
      map: { collide() {}, R: 99 },
      fx,
      props: [],
      seed: 1,
    } as unknown as Arena;
    this.slime('green', 6.3, 2.9, 0.62, watcher);
    this.slime('pink', 0.6, 2.75, 0.6, watcher);
    this.slime('green', 13, 3.9, 0.95, wander([13, 9.2, 7.4, 9.8, 14], 3.9));
    this.slime('blue', -14, 3.4, 0.9, wander([-14, -9.4, -7.6, -10, -15], 3.3));
    this.slime('gold', 16, -14.3, 0.6, wander([16, 9, 5, 1, -4, -9, -17], -14.3));
    this.star.set(0, 0, 3, 0);
    scene.add(this.group);
  }
  private slime(kind: string, x: number, z: number, s: number, brain: (e: Enemy) => Brain) {
    if (!ENEMIES[kind]) return;
    const e = new Enemy(kind, x, z, 1, 1, s);
    e.def = { ...e.def, brain };
    this.group.add(e.body.mesh);
    this.slimes.push(e);
  }
  private launch(l: Lantern) {
    l.t = 0;
    l.life = rnd(34, 52);
    l.x = rnd(-13, 9);
    l.z = rnd(-13, -5);
    l.v = rnd(0.2, 0.3);
    l.s = lerp(1.05, 0.62, clamp((-l.z - 5) / 8, 0, 1));
  }
  /** Dress the company by the fire in what the player owns. The chosen hero gets the best seat, and the rest keep their order. */
  private cast(cls: Cls) {
    [cls, ...HEROES.filter((c) => c !== cls)].forEach((c, i) => {
      const g = this.gear(c),
        key = g.key,
        s = SEATS[i],
        x = FIRE.x + s.x,
        z = FIRE.z + s.z,
        f = s.f;
      let h = this.heroes.find((o) => o.cls === c);
      if (h && h.key !== key) {
        h.m.dress(g.gear);
        h.key = key;
      }
      if (!h) {
        h = { cls: c, key, stand: false, m: new HeroModel(c, g.gear), p: V(), f };
        this.heroes.push(h);
        this.group.add(h.m.group);
      }
      h.p.set(x, heightAt(x, z), z);
      h.f = f;
      h.stand = !!s.stand;
    });
  }

  update(dt: number, cls: Cls) {
    this.t += dt;
    this.clock += dt;
    this.cast(cls);
    for (const h of this.heroes) {
      const c = h.stand ? null : h.cls === 'mage' ? 'sitM' : 'sit';
      if (!c) h.m.stop();
      else if (h.m.clip !== c || h.m.clipT > 5.9) h.m.play(c);
      h.m.update(dt, h.p, h.f, ZERO);
    }
    this.fire(dt);
    this.life(dt);
    this.lanterns.forEach((l) => {
      l.t += dt;
      if (l.t > l.life) this.launch(l);
      const y = WATER_Y + 0.25 + Math.max(0, l.t - 3) * l.v,
        x = l.x + l.t * 0.1 + Math.sin(l.t * 0.35 + l.z) * 0.5,
        k = smooth(0, 2.5, l.t) * smooth(0, 5, l.life - l.t);
      l.m.position.set(x, y + Math.sin(l.t * 0.8) * 0.05, l.z);
      l.m.rotation.set(Math.sin(l.t * 0.7) * 0.07, l.t * 0.2, Math.cos(l.t * 0.6) * 0.08);
      l.m.scale.setScalar(Math.max(0.001, l.s * k));
      if (y < 3.4) this.fx.light(l.m.position.clone(), 3.4, V(1.7, 0.85, 0.28).multiplyScalar(k * (1 - y / 4)), 2.4 - y * 0.3);
      this.fx.parts.add({
        x,
        y,
        z: l.z,
        life: 0.034,
        s0: 1.5 * l.s * k,
        s1: 1.5 * l.s * k,
        shape: SHAPE.GLOW,
        r: 0.55,
        g: 0.26,
        b: 0.08,
        a: 0.55,
      });
      if (l.t < 4 && Math.random() < dt * 0.7) this.fx.ripple(x, l.z, 0.5);
    });
    this.boat.position.set(-6.15, WATER_Y + 0.06 + Math.sin(this.t * 0.9) * 0.025, -1.7);
    this.boat.rotation.set(Math.sin(this.t * 0.7) * 0.03, 0.55 + Math.sin(this.t * 0.23) * 0.05, Math.sin(this.t * 0.9 + 1) * 0.045);
    if (Math.random() < dt * 0.35) this.fx.ripple(-6.1, -1.7, 0.5);
    for (const e of this.slimes) e.update(dt, this.stub, this.clock);
    for (const e of this.eyes) {
      e.t -= dt;
      if (e.t < 0) {
        e.on = !e.on;
        // Mostly long stares broken by quick blinks
        e.t = e.on ? rnd(1.2, 4) : Math.random() < 0.65 ? 0.13 : rnd(4, 11);
        e.m.visible = e.on;
      }
    }
    const u = this.sky.material.uniforms;
    u.uBeat.value = Math.sin(this.t * 0.5);
    this.starT -= dt;
    if (this.starT < 0) {
      this.starT = rnd(7, 16);
      this.star.set(rnd(-6, 12), rnd(5, 9), rnd(1.6, 2.8), 1.3);
    }
    if (this.star.w > 0) {
      this.star.x += dt * 11;
      this.star.y -= dt * 4.6;
      this.star.w -= dt * 1.7;
    }
  }
  private fire(dt: number) {
    const p = this.fx.parts,
      y0 = heightAt(FIRE.x, FIRE.z),
      n = this.mobile ? 0.7 : 1,
      fl = 0.86 + 0.09 * Math.sin(this.t * 11) + 0.07 * Math.sin(this.t * 17.3 + 1) + 0.05 * Math.sin(this.t * 29),
      on = (r: number) => Math.random() < dt * r * n;
    this.fx.light(V(FIRE.x + Math.sin(this.t * 9) * 0.04, y0 + 0.85, FIRE.z + 0.1), 7.4, V(3.1, 1.35, 0.4).multiplyScalar(fl), 99);
    for (let i = 0; i < 2; i++)
      if (on(34)) {
        const a = rnd(6.28),
          d = rnd(0.22);
        p.add({
          x: FIRE.x + Math.cos(a) * d,
          y: y0 + rnd(0.1, 0.26),
          z: FIRE.z + Math.sin(a) * d,
          vx: -Math.cos(a) * 0.25 + 0.06,
          vy: rnd(0.8, 1.5),
          life: rnd(0.45, 0.8),
          s0: rnd(0.42, 0.62),
          s1: 0.1,
          shape: SHAPE.FLAME,
          r: 2.7,
          g: 0.95,
          b: 0.16,
          a: 0.85,
        });
      }
    if (on(9))
      p.add({
        x: FIRE.x + rnd(-0.2, 0.2),
        y: y0 + 0.5,
        z: FIRE.z,
        vx: rnd(-0.1, 0.35),
        vy: rnd(0.9, 1.9),
        sway: 0.9,
        life: rnd(1.4, 3.4),
        s0: 0.055,
        s1: 0.03,
        r: 3.4,
        g: 1.3,
        b: 0.25,
      });
    if (on(2.4))
      p.add({
        x: FIRE.x,
        y: y0 + 1.1,
        z: FIRE.z,
        vx: 0.16,
        vy: 0.62,
        life: 4.5,
        s0: 0.35,
        s1: 1.7,
        shape: SHAPE.PUFF,
        add: 0.25,
        r: 0.09,
        g: 0.08,
        b: 0.1,
        a: 0.3,
      });
  }
  private life(dt: number) {
    const p = this.fx.parts,
      on = (r: number) => Math.random() < dt * r * (this.mobile ? 0.6 : 1);
    if (on(5)) {
      const far = Math.random() < 0.35;
      p.add({
        x: rnd(-12, 12),
        y: rnd(0.3, 2.2),
        z: far ? rnd(-14, -10) : rnd(0, 5),
        vx: rnd(-0.15, 0.15),
        vy: rnd(-0.05, 0.12),
        sway: 0.8,
        life: rnd(3, 6),
        s0: far ? 0.05 : 0.075,
        s1: far ? 0.05 : 0.075,
        r: 1.3,
        g: 2.6,
        b: 0.5,
      });
    }
    // Ground mist sliding over the lake
    if (on(1.5))
      p.add({
        x: rnd(-15, 12),
        y: WATER_Y + rnd(0.15, 0.5),
        z: rnd(-13.5, -4),
        vx: rnd(0.12, 0.3),
        life: 9,
        s0: 2,
        s1: 4.2,
        shape: SHAPE.PUFF,
        add: 0.6,
        r: 0.03,
        g: 0.075,
        b: 0.095,
        a: 0.24,
      });
    this.fishT -= dt;
    if (this.fishT < 0) {
      this.fishT = rnd(2.5, 7);
      const x = rnd(-6, 9),
        z = rnd(-9, -2.5);
      if (heightAt(x, z) < WATER_Y - 0.15) {
        this.fx.ripple(x, z, 1.1);
        p.burst(5, V(x, WATER_Y, z), 0.5, 1.5, { life: 0.5, s0: 0.05, s1: 0.02, grav: 6, r: 0.5, g: 0.9, b: 1.0 });
      }
    }
  }

  /** Where the camera wants to be. Each menu page has its own framing. */
  camera(P: Pipeline, dt: number, calm: boolean) {
    const tall = innerHeight > innerWidth * 1.1,
      wide = innerWidth / innerHeight,
      cx = tall ? FIRE.x : Math.max(-0.4, FIRE.x - Math.max(0, wide - 0.9) * 3.7),
      T: Record<View, [number, number, number, number]> = tall
        ? {
            intro: [FIRE.x, 6.4, 0.95, LOW],
            menu: [FIRE.x, 0.35, 1.06, LOW],
            panel: [FIRE.x, -0.8, 1.2, LOW],
            pick: [FIRE.x, -2.2, 1.45, LOW],
            leave: [FIRE.x, 1.1, 1.8, LOW + 0.05],
          }
        : {
            intro: [cx, 8.3, 0.86, LOW],
            menu: [cx, 3.05, 1.08, LOW],
            panel: [cx - 0.9, 2.9, 1.14, LOW],
            pick: [cx + 0.6, 2.6, 1.2, LOW],
            leave: [FIRE.x, 1.5, 1.75, LOW + 0.05],
          },
      g = T[this.view],
      a = this.at;
    if (this.fresh) {
      this.fresh = false;
      [a.x, a.y, a.zoom, a.pitch] = g;
    }
    const k = calm ? 1 : damp(this.view === 'leave' ? 2.6 : this.view === 'menu' ? 1.7 : 2.4, dt);
    a.x += (g[0] - a.x) * k;
    a.y += (g[1] - a.y) * k;
    a.zoom += (g[2] - a.zoom) * k;
    a.pitch += (g[3] - a.pitch) * k;
    if (Math.abs(a.zoom - g[2]) < 0.0015) a.zoom = g[2];
    if (Math.abs(a.pitch - g[3]) < 0.0005) a.pitch = g[3];
    this.look.lerp(this.aim, damp(2.2, dt));
    const s = calm ? 0 : 1,
      dx = (Math.sin(this.t * 0.13) * 0.32 + this.look.x * 0.45) * s,
      dy = (Math.sin(this.t * 0.17 + 2) * 0.1 + this.look.y * 0.16) * s;
    P.target.set(a.x + dx, a.y + dy, 0);
    P.zoom = a.zoom;
    P.pitch = a.pitch;
    P.yaw = 0;
    // The backdrop slides a little less than the forest, which reads as distance
    (this.sky.material.uniforms.uPan.value as THREE.Vector2).set(a.x + dx - cx, 0);
    // Nothing here should open the window that shows a hero behind scenery
    G.uHero.value.copy(P.target).addScaledVector(P.view, 41);
  }
  static reset(P: Pipeline) {
    P.yaw = Math.PI / 4;
    P.pitch = PITCH;
    P.zoom = 1.04;
  }
  dispose() {
    this.heroes.forEach((h) => h.m.dispose());
    this.slimes.forEach((e) => e.dispose());
    (this.sky.material.uniforms.uCity.value as THREE.Texture).dispose();
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    this.group.removeFromParent();
  }
}
const ZERO = V();

function boatGeo() {
  const hull = new THREE.SphereGeometry(1, 18, 9, 0, 6.2832, Math.PI / 2, Math.PI / 2).scale(1.15, 0.42, 0.46),
    p = hull.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setY(i, Math.max(-0.24, p.getY(i)) + x * x * 0.13 + 0.16);
  }
  hull.computeVertexNormals();
  const W = { pat: PAT.PLANK };
  return merge([
    part(hull, '#6a4a30', W),
    part(new THREE.BoxGeometry(0.2, 0.05, 0.78).translate(-0.3, 0.12, 0), '#80603c', W),
    part(new THREE.BoxGeometry(0.2, 0.05, 0.74).translate(0.42, 0.13, 0), '#80603c', W),
    part(new THREE.CylinderGeometry(0.022, 0.022, 1.7, 6).rotateZ(1.42).translate(0.1, 0.24, 0.2), '#8a6a44'),
    part(new THREE.BoxGeometry(0.34, 0.03, 0.14).rotateZ(-0.15).translate(1.0, 0.37, 0.2), '#8a6a44'),
    part(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6).translate(-1.02, 0.5, 0), '#3a2c20'),
    part(new THREE.BoxGeometry(0.13, 0.19, 0.13).translate(-1.02, 0.86, 0), '#ffc46a', { pat: PAT.WINDOW, emis: 2.2 }),
    part(new THREE.ConeGeometry(0.13, 0.1, 4).rotateY(0.785).translate(-1.02, 1.0, 0), '#2b2e36'),
  ]);
}

// ------------------------------------------------------------------ slimes with nothing better to do
/** Sits by the fire, hops on the spot now and then, and looks around. */
function* watcher(e: Enemy): Brain {
  const x = e.pos.x,
    z = e.pos.z;
  for (;;) {
    for (let t = rnd(1.5, 4); t > 0; t -= e.dt) {
      e.look(FIRE.x + Math.sin(t) * 1.6, FIRE.z + 2.2, 3);
      yield;
    }
    e.act('squash', 0.3);
    yield 0.3;
    e.act('');
    e.leap(x + rnd(-0.2, 0.2), z + rnd(-0.12, 0.12), rnd(0.32, 0.46));
    yield 0.5;
  }
}
/** Hops along the shore through a list of stops, then turns round. */
function wander(stops: number[], z: number) {
  return function* (e: Enemy): Brain {
    for (let i = 1, d = 1; ; i += d) {
      if (i >= stops.length || i < 0) {
        d = -d;
        i += d;
        yield rnd(3, 8);
        continue;
      }
      while (Math.abs(stops[i] - e.pos.x) > 0.5) {
        const nx = e.pos.x + clamp(stops[i] - e.pos.x, -1.15, 1.15);
        for (let t = 0.32; t > 0; t -= e.dt) {
          e.look(nx, z, 10);
          yield;
        }
        e.act('squash', 0.22);
        yield 0.22;
        e.act('');
        e.leap(nx, z + rnd(-0.15, 0.15), 0.46);
        yield rnd(0.5, 0.75);
      }
      // Turn to the camera and stare before moving on
      for (let t = rnd(1.4, 3.5); t > 0; t -= e.dt) {
        e.look(e.pos.x + 0.6, e.pos.z + 4, 5);
        yield;
      }
    }
  };
}
