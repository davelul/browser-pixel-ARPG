/**
 * The way through a portal, drawn on a canvas of its own. It normally lives in a worker (see rift.ts), so it keeps moving
 * while the page is busy building the next place. It therefore knows nothing about the game or three.js.
 */
export const COLS = 8,
  ROWS = 4;
export type RGB = [number, number, number];
/** Places on the screen are 0..1 from the bottom left corner. */
export type RiftMsg =
  | { t: 'init'; canvas: OffscreenCanvas; calm: boolean }
  | { t: 'size'; w: number; h: number }
  /** A hole that grows out of a spot until the tunnel fills the screen. */
  | { t: 'open'; x: number; y: number; dur: number; from: RGB; to: RGB }
  /** The spot moves with the camera while the hole grows or shrinks. */
  | { t: 'at'; x: number; y: number }
  | { t: 'close'; x: number; y: number; dur: number }
  | { t: 'off' }
  /** How many heroes run through, and one picture of hero `row` in stride number `col`. */
  | { t: 'team'; n: number }
  | { t: 'pic'; row: number; col: number; n: number; px: Uint8Array }
  /** This one has arrived already and runs on ahead, out of sight. */
  | { t: 'ahead'; row: number };

const VS = `#version 300 es
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 uRes; uniform float uT,uGo,uMix,uOut,uN; uniform vec3 uA,uB; uniform vec4 uIris; uniform vec4 uHero[${ROWS}]; uniform sampler2D uPic;
float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; float asp=uRes.x/uRes.y;
  // --- the hole this is seen through
  vec2 d=(uv-uIris.xy)*vec2(asp,1.); float dl=length(d),da=atan(d.y,d.x);
  float rag=(noise(vec3(cos(da)*2.2,sin(da)*2.2,uT*1.9))-.5)*.13+(noise(vec3(cos(da)*6.,sin(da)*6.,uT*3.4))-.5)*.05;
  float edge=uIris.z-dl+rag*min(1.,uIris.z*3.);
  vec3 lit=mix(uA,uB,uMix);
  if(edge<-.09){ o=vec4(0.); return; }
  float seen=smoothstep(-.006,.006,edge),rim=exp(-abs(edge)*(edge>0.?16.:46.))*uIris.w;
  // --- the tunnel
  vec2 p=(uv-.5)*vec2(asp,1.); if(asp<1.) p/=mix(1.,asp,.35);
  vec2 bend=vec2(sin(uGo*.21),cos(uGo*.17)*.6)*.05; vec2 q=p-vec2(0.,.07)-bend*(1.-.6*min(1.,length(p)*2.));
  float r=length(q)+.0001,a=atan(q.y,q.x),z=.42/(r+.035),w=z+uGo,tw=a+z*.32+uT*.12;
  vec3 s=vec3(cos(tw)*1.9,sin(tw)*1.9,w*.9);
  float n=noise(s)*.6+noise(s*2.3+7.)*.4, m=noise(vec3(cos(tw+n*1.4)*3.4,sin(tw+n*1.4)*3.4,w*.55+n));
  float vein=pow(1.-abs(2.*m-1.),7.),near=smoothstep(.02,.55,r);
  vec3 deep=mix(vec3(.020,.022,.050),lit*.10,.55);
  vec3 c=mix(deep,lit*.62,n*n*.95)*(.45+.75*near); c+=lit*vein*(.22+.75*near)*.8+vec3(1.,.95,.85)*pow(vein,4.)*.28*near;
  // light that shoots past
  float k=a/6.28318*34.,id=floor(k); float h=hash(vec3(id,3.,1.)); float along=fract(w*(.11+.05*h)+h*9.);
  float line=smoothstep(.32*h+.04,0.,abs(fract(k)-.5))*smoothstep(.62,.95,along)*smoothstep(1.,.95,along)*step(.45,h)*near; c+=mix(lit,vec3(1.,.93,.78),.55)*line*1.25;
  // the road of light underfoot
  float y=-(q.y+.035); if(y>0.){ float zf=.16/(y+.012),x=abs(q.x)/(y+.02); float road=smoothstep(1.02,.86,x),tile=smoothstep(.0,.12,abs(fract(zf*1.7+uGo*1.15)-.5)-.03);
    float fade=smoothstep(.0,.16,y); c=mix(c,c*.35+lit*.17*tile+vec3(.02),road*fade*.8); c+=lit*smoothstep(.10,.0,abs(x-.94))*fade*.85; }
  // the way out
  float core=exp(-r*r*mix(150.,14.,uOut))*mix(.95,1.2,uOut)+exp(-r*mix(9.,3.6,uOut))*mix(.42,.62,uOut); vec3 day=mix(uB,vec3(1.,.97,.9),.5); c+=day*core;
  c*=1.-.45*smoothstep(.45,1.05,length(p));
  // --- heroes, seen from behind
  for(int i=0;i<${ROWS};i++){ if(float(i)>=uN) break; vec4 H=uHero[i]; if(H.w<=.003) continue;
    vec2 g=(p-H.xy)/H.z+.5; c*=1.-.5*H.w*exp(-dot((g-vec2(.5,.09))*vec2(3.2,11.),(g-vec2(.5,.09))*vec2(3.2,11.)));
    if(g.x<=0.||g.y<=0.||g.x>=1.||g.y>=1.) continue;
    float f=floor(mod(uT*11.5+float(i)*3.,${COLS}.)); vec2 cell=vec2(${COLS}.,${ROWS}.); vec4 t=texture(uPic,(vec2(f,float(i))+clamp(g,.004,.996))/cell);
    if(t.a<.02) continue; vec3 b=pow(t.rgb/t.a,vec3(.52))*1.08;
    float al=t.a,up=texture(uPic,(vec2(f,float(i))+clamp(g+(bend-(p-vec2(0.,.07)))*.05/max(r,.12),.004,.996))/cell).a;
    b=b*(.62+.4*lit)+day*(1.-up)*.8; c=mix(c,b,al*H.w); }
  c=c/(1.+max(vec3(0.),c-.72)*.75);
  c=mix(c,mix(lit,vec3(1.,.96,.88),.55)*1.15,min(1.,rim*.95));
  float al=max(seen,min(1.,rim)); o=vec4(min(c,1.)*al,al*mix(1.,.55,1.-seen)); }`;

const ease = (u: number) => u * u * (3 - 2 * u);
interface Runner {
  got: number;
  born: number;
  ahead: number;
}

export class Tunnel {
  private gl: WebGL2RenderingContext;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private on = false;
  private last = 0;
  private time = 0;
  private go = 0;
  private x = 0.5;
  private y = 0.5;
  /** Since the hole began to grow, and to shrink. Below zero means it has not. */
  private since = 0;
  private shut = -1;
  private durIn = 0.4;
  private durOut = 0.5;
  private from: RGB = [1, 1, 1];
  private to: RGB = [1, 1, 1];
  private cell = 0;
  private n = 0;
  private team: Runner[] = [];
  constructor(
    private canvas: OffscreenCanvas | HTMLCanvasElement,
    private calm: boolean,
  ) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      premultipliedAlpha: true,
    }) as WebGL2RenderingContext | null;
    if (!gl) throw new Error('no webgl2');
    this.gl = gl;
    const pr = gl.createProgram();
    for (const [k, src] of [
      [gl.VERTEX_SHADER, VS],
      [gl.FRAGMENT_SHADER, FS],
    ] as const) {
      const s = gl.createShader(k)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(pr, s);
    }
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS))
      throw new Error(
        `tunnel: ${gl
          .getAttachedShaders(pr)
          ?.map((s) => gl.getShaderInfoLog(s))
          .join(' ')}`,
      );
    gl.useProgram(pr);
    for (const k of ['uRes', 'uT', 'uGo', 'uMix', 'uOut', 'uN', 'uA', 'uB', 'uIris', 'uHero']) this.u[k] = gl.getUniformLocation(pr, k);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  handle(m: Exclude<RiftMsg, { t: 'init' }>) {
    const gl = this.gl;
    switch (m.t) {
      case 'size':
        this.canvas.width = m.w;
        this.canvas.height = m.h;
        gl.viewport(0, 0, m.w, m.h);
        break;
      case 'open':
        Object.assign(this, { x: m.x, y: m.y, durIn: m.dur, from: m.from, to: m.to, since: 0, shut: -1, go: 0 });
        this.team.forEach((h) => (h.ahead = -1));
        this.start();
        break;
      case 'at':
        this.x = m.x;
        this.y = m.y;
        break;
      case 'close':
        Object.assign(this, { x: m.x, y: m.y, durOut: m.dur, shut: 0 });
        break;
      case 'off':
        this.on = false;
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        break;
      case 'team':
        this.n = Math.min(ROWS, m.n);
        this.team = Array.from({ length: this.n }, () => ({ got: 0, born: -1, ahead: -1 }));
        break;
      case 'pic':
        if (m.n !== this.cell) {
          this.cell = m.n;
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, m.n * COLS, m.n * ROWS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        }
        gl.texSubImage2D(gl.TEXTURE_2D, 0, m.col * m.n, m.row * m.n, m.n, m.n, gl.RGBA, gl.UNSIGNED_BYTE, m.px);
        if (this.team[m.row]) this.team[m.row].got |= 1 << m.col;
        break;
      case 'ahead':
        if (this.team[m.row]) this.team[m.row].ahead = 0;
    }
  }
  private start() {
    if (this.on) return;
    this.on = true;
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }
  private frame = (now: number) => {
    if (!this.on) return;
    requestAnimationFrame(this.frame);
    this.step(Math.min(0.05, Math.max(0, (now - this.last) / 1000)));
    this.last = now;
  };
  private step(dt: number) {
    const { gl, u } = this,
      W = this.canvas.width,
      H = this.canvas.height,
      slow = this.calm ? 0.25 : 1;
    this.time += dt * slow;
    this.since += dt;
    if (this.shut >= 0) this.shut += dt;
    const out = this.shut < 0 ? 0 : Math.min(1, this.shut / this.durOut),
      open = Math.min(1, this.since / this.durIn);
    this.go += dt * slow * (2.6 + 3.4 * ease(Math.min(1, this.since)) + 5 * out);
    const far = Math.hypot(Math.max(this.x, 1 - this.x) * (W / H), Math.max(this.y, 1 - this.y)) + 0.16,
      // Quick at the start of the journey, gentle at the end of it
      r = out > 0 ? far * (1 - out) ** 1.9 : far * open ** 1.8;
    gl.uniform2f(u.uRes, W, H);
    gl.uniform1f(u.uT, this.time);
    gl.uniform1f(u.uGo, this.go);
    gl.uniform1f(u.uMix, out > 0 ? 1 : ease(Math.min(1, this.since / 1.3)));
    gl.uniform1f(u.uOut, ease(Math.min(1, out * 2.2)));
    gl.uniform3f(u.uA, ...this.from);
    gl.uniform3f(u.uB, ...this.to);
    gl.uniform4f(u.uIris, this.x, this.y, out >= 1 ? -9 : r, 1);
    const v = new Float32Array(ROWS * 4),
      wide = Math.min(1, W / H / 0.9);
    this.team.forEach((h, i) => {
      if (h.got !== (1 << COLS) - 1) return;
      if (h.born < 0) h.born = 0;
      h.born += dt;
      if (h.ahead >= 0) h.ahead += dt;
      const a = Math.max(0, h.ahead) / 0.9 + out * 0.9,
        k = 1 / (1 + a * a * 9),
        // First is in the middle, friends to the sides and a little ahead
        side = i ? (i % 2 ? -1 : 1) * Math.ceil(i / 2) : 0,
        s = (0.5 - Math.abs(side) * 0.055) * wide * k * (1 + 0.5 * (1 - ease(Math.min(1, h.born / 0.45)))),
        bob = this.calm ? 0 : Math.sin(this.time * 2.1 + i * 2) * 0.006;
      v.set(
        [
          side * 0.25 * wide * k,
          (-0.2 + Math.abs(side) * 0.035) * k + 0.05 * (1 - k) + bob,
          s,
          Math.min(1, h.born * 6) * Math.min(1, Math.max(0, 2.2 - a * 1.9)),
        ],
        i * 4,
      );
    });
    gl.uniform1f(u.uN, this.n);
    gl.uniform4fv(u.uHero, v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
