/**
 * The logo is a small pixel canvas: carved, gilded letters with slime creeping over them and a
 * flame where the i should have its dot. The two bitmaps were traced once from the typefaces
 * Grenze Gotisch and Almendra (SIL Open Font License), so nothing has to load before the title shows.
 */
import { vnoise } from '../engine/util';

const BIG = {
    w: 262,
    h: 54,
    d: 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AH8AQAAAAAAAACABwAAAAAAAAAAAAAAAAAAAAAAAACA/4D/AAAAAAAAAAD+AwAAAAAAAAAAAAAAAAAAAAAA/gPwP+A/AAAAAAAAAID/AQAAAAAAAAAAAAAAAAAAAADg/z/8D/gPAAAAAAAAAOB/AAAAAAAAAAAAAAAAAAAAAAD8/w/+A/wBAAAAAAAAAPgfAAAAAAAAAAAAAAAAAAAAAMD//wP+AD8AAAAAAAAAAPgHAAAAAAAAAAAAAAAAAAAAAPgH/oA/gAMAAAAAAAAAAP4BAAAAAAAAAAAAAAAAAAAAAP8BPuAPAAAAAAAAAAAAgD8AAAAAAAAAAAAAAAAAAAAA4H+AD/gDAAAAAAAAAAAA4A8AAAAAAAAAAAAAAAAAAAAA/B/gA/4AAAAAAAAAAAAA+AMAAAAAAAAAAAAAAAAAAACA8wfwgD8AD8CDB/gAAP8H/uADAPADAMAHAAAfADz4AADg/AM84A/+B//xD/8A8P+BP/wBAP8DAPw/APAf8B//AAA4/wMP+IP/wf/+538A/n/gj/8A8P8DgP8/AP8P/Pd/AADO/wMA/uB/8P///z/A/x/4838A/v8B+P8P4P8H//8/AIDz/wOAP/Af/P///w/4+Qf+/h/gj/8AP/8DfvzB//8PAOD8/wPgD/gH/P///wN/4IH//w/8wT/gD//AH/7A//8DADj+/wP4A/4B//Ef/8AfeOD//4N/8B/8wz/4hz/wH/8AABz+/wH+gH/AP/yDf/APHvg//+Af+Af/8A/+4Q/8gz8AAA/+/4A/4B/wD//gH/wPAP6DP/gH/sE//IN/+Af/4B8AgA/+f+AP+Af8wz/4B/8HgH/gD/6Bf/AH/+AP/sE/+AcAgA/+H/gD/gH/8A/+gf8H4B/8gX/gP/7BP/jjf/AP/gEAwA//B/6Af8A//IN/4P8H+Ad/8B/4j3/wD///H/yDfwAAwA//gT/gH/AP/+Af8P8D/uEP/Af+4x/8w///B//gHwAAwA9/4A/4B/zDP/gH+P+Bf/4B/4H/+Af/8P9/wD/4BwBwwMcf+AP+Af/wD/4B+P/g3z/Af+Af/sM//AcA8A/+AQA+wPMH/oB/wD/8g38A/D/49w/wH/iH//AP/wAA/IN/AIAP4PyBP+Af8A//4B88/B/++Qf8B/7BP/yDfwAA/+AfAOADMH/gD/gH/MM/+AcP/Id//gP+gX/wD//gHwDAP/gHAPgBzB/4A/4B//AP/sEH/uAf/4B/4B/85z/4BwDwD/4BAH4A+AP+gH/AP/yDf/CBP/jHf+A/+AP+/w/+AwD8g38AgP8Af4A/4B/wD//gH3zgD/7hP/AP/gD//wP//wP/4B8A4P/xD+A/+B/8z//4H//5gf/4P/zvH4D//8D//8B/+A8A+P//AfgP/gf/8z/+x/8/4H/8D/7/AcD/P+D/P/A//gcA/v8fAP6D/8H/+I//8f8H+B//A/4fAODnD/D/B/yP/wGA//8BgP/Af+Af/sN//P8A/IP/AP4DAPz4A/A/AP7BPwAAwB8AgAHgADAABmAA8A8ABoABADAAgB/+AOAAAANgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA+MM/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf/APAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgD/wBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4Az8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD8xwcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMD/HwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAOD/AwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
  },
  SMALL = {
    w: 94,
    h: 20,
    d: 'AAAAPgAAAAAAAOAAPwCABwAAAAAAADiABwDgARAAAAAAAAzgAQBwAAcAAAAAAAB48H+c4Q8OzwEP8AEeOA/3cEGHe6AHOIAHzsM7HNjjP+wBDuCB83AOB/d4j3OAA3jgPJzD4T/O4x/gAB44D3dweIDzPAA4gAfOwx0cHuA8DwAO4In7eAeXRziPQ4ADeOY/nsPHH87jD+AA/3GP7+HgwffwAXwAAMADAAAAAAAAAAAAgHEAAAAAAAAAAAAA4AwAAAAAAAAAAAAA+AEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==',
  };
const MX = 8,
  TOP = 21,
  W = BIG.w + MX * 2,
  H = TOP + BIG.h + 12,
  FX = MX + 57,
  FY = TOP + 11;

type C = readonly [number, number, number];
const mix = (a: C, b: C, t: number): C => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const GOLD: C[] = [
  [255, 246, 206],
  [255, 221, 128],
  [244, 172, 62],
  [205, 112, 34],
  [138, 62, 28],
];
const ramp = (t: number): C => {
  const k = Math.max(0, Math.min(3.999, t * 4)),
    i = Math.floor(k);
  return mix(GOLD[i], GOLD[i + 1], Math.round((k - i) * 3) / 3);
};
function bits(b: typeof BIG) {
  const s = atob(b.d),
    m = new Uint8Array(b.w * b.h);
  for (let i = 0; i < m.length; i++) m[i] = (s.charCodeAt(i >> 3) >> (i & 7)) & 1;
  return m;
}

export class Logo {
  el = document.createElement('div');
  private c = document.createElement('canvas');
  private x: CanvasRenderingContext2D;
  private base: ImageData;
  private out: ImageData;
  private face = new Uint8Array(W * H);
  /** First letter pixel in each column, or 0. */
  private crest = new Int16Array(W);
  private foot: [number, number][] = [];
  private drips: { x: number; w: number; l: number; p: number; v: number }[] = [];
  private drops: { x: number; y: number; v: number }[] = [];
  private t = 0;
  private due = 0;
  private dropT = 1.5;

  constructor() {
    this.el.className = 'logo';
    this.el.setAttribute('role', 'heading');
    this.el.setAttribute('aria-level', '1');
    this.el.setAttribute('aria-label', 'Lyktene i Slimskogen');
    this.c.width = W;
    this.c.height = H;
    this.el.append(this.c);
    this.x = this.c.getContext('2d')!;
    this.base = this.x.createImageData(W, H);
    this.out = this.x.createImageData(W, H);
    this.carve();
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  /** Whole device pixels per logo pixel, so it stays as crisp as the game behind it. */
  resize() {
    const r = devicePixelRatio || 1,
      tall = innerHeight > innerWidth * 1.1,
      room = Math.min(innerWidth * (tall ? 0.97 : 0.47), innerHeight) * r,
      k = Math.max(1, Math.floor(room / W));
    this.c.style.width = `${(W * k) / r}px`;
    this.c.style.height = `${(H * k) / r}px`;
  }

  private carve() {
    const m = bits(BIG),
      f = this.face;
    // The dot of the i is a flame, drawn live
    for (let y = 0; y < 14; y++) m.fill(0, y * BIG.w + 49, y * BIG.w + 64);
    for (let y = 0; y < BIG.h; y++) for (let x = 0; x < BIG.w; x++) if (m[y * BIG.w + x]) f[(y + TOP) * W + x + MX] = 1;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : f[y * W + x]),
      // How far each pixel lies inside the letter, capped: the height of a chiselled surface
      deep = new Float32Array(W * H),
      R = 5;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (!at(x, y)) continue;
        let d = R;
        for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (!at(x + i, y + j)) d = Math.min(d, Math.hypot(i, j));
        deep[y * W + x] = d;
      }
    const h = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : deep[y * W + x]),
      px = (x: number, y: number, c: C, a = 255) => this.base.data.set([c[0], c[1], c[2], a], (y * W + x) * 4);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (at(x, y)) {
          const gx = h(x + 1, y) - h(x - 1, y),
            gy = h(x, y + 1) - h(x, y - 1),
            lit = (gx * 0.55 + gy * 0.85) / 2,
            v = (y - TOP - 5) / 36,
            grain = (vnoise(x * 0.5, y * 0.22) - 0.5) * 0.16;
          let t = 0.2 + v * 0.42 - lit * 0.36 + grain;
          if (h(x, y) <= 1) t += lit > 0 ? -0.12 : 0.24;
          // The horizon line of polished metal
          if (Math.abs(v - 0.56) < 0.03 && h(x, y) > 1.5) t += 0.22;
          px(x, y, ramp(t));
          if (!this.crest[x] || y < this.crest[x]) this.crest[x] = this.crest[x] || y;
          if (!at(x, y + 1) && y > TOP + 34) this.foot.push([x, y]);
          continue;
        }
        // Thickness below, then a dark outline round everything
        let up = 0;
        for (let k = 1; k <= 3; k++) if (at(x, y - k)) up = up || k;
        if (up) {
          px(x, y, up === 1 ? [112, 48, 26] : up === 2 ? [78, 32, 24] : [48, 20, 22]);
          continue;
        }
        let near = false;
        for (let j = -4; j <= 1; j++) for (let i = -1; i <= 1; i++) near ||= !!at(x + i, y + j);
        if (near) px(x, y, [14, 9, 18]);
      }
    const s = bits(SMALL),
      sa = (x: number, y: number) => (x < 0 || y < 0 || x >= SMALL.w || y >= SMALL.h ? 0 : s[y * SMALL.w + x]);
    for (let y = -1; y < SMALL.h + 2; y++)
      for (let x = -1; x <= SMALL.w; x++) {
        const X = x + MX + 72,
          Y = y + 2;
        if (Y < 0) continue;
        if (sa(x, y)) px(X, Y, mix([255, 238, 190], [226, 150, 66], y / 16));
        else {
          let n = false;
          for (let j = -2; j <= 1; j++) for (let i = -1; i <= 1; i++) n ||= !!sa(x + i, y + j);
          if (n && !this.base.data[(Y * W + X) * 4 + 3]) px(X, Y, [18, 11, 20]);
        }
      }
    for (let x = MX; x < W - MX; x++) {
      if (!this.wet(x) || Math.random() > 0.3) continue;
      if (this.drips.some((d) => Math.abs(d.x - x) < 6)) continue;
      this.drips.push({
        x,
        w: Math.random() < 0.4 ? 2 : 1,
        l: 5 + Math.random() * 15,
        p: Math.random() * 9,
        v: 0.25 + Math.random() * 0.4,
      });
    }
  }
  /** Where the slime has settled, in pixels of thickness. */
  private wet(x: number) {
    if (!this.crest[x]) return 0;
    const n = vnoise(x * 0.055 + 3.3, 2);
    return n < 0.42 ? 0 : Math.min(1, (n - 0.42) * 9) * (2 + vnoise(x * 0.3, 7) * 3);
  }

  update(dt: number) {
    this.t += dt;
    this.due -= dt;
    this.dropT -= dt;
    for (const d of this.drops) {
      d.v += dt * 95;
      d.y += d.v * dt;
    }
    if (this.due > 0 || !this.el.isConnected) return;
    this.due = 1 / 15;
    if (this.dropT < 0 && this.foot.length) {
      this.dropT = 0.7 + Math.random() * 2.2;
      const f = this.foot[Math.floor(Math.random() * this.foot.length)];
      if (this.wet(f[0])) this.drops.push({ x: f[0], y: f[1] + 1, v: 0 });
    }
    this.drops = this.drops.filter((d) => d.y < H);
    this.paint();
  }
  private paint() {
    const o = this.out.data,
      t = this.t,
      f = this.face;
    o.set(this.base.data);
    // A glint runs across the gold now and then
    const g = ((t * 95) % 900) - 60;
    for (let y = TOP; y < H - 10; y++)
      for (let x = Math.max(0, Math.floor(g - y * 0.7)); x < Math.min(W, g - y * 0.7 + 13); x++)
        if (f[y * W + x]) {
          const i = (y * W + x) * 4,
            k = (x + y) % 2 || x - g + y * 0.7 > 4 ? 0.6 : 0.3;
          o[i] += (255 - o[i]) * k;
          o[i + 1] += (252 - o[i + 1]) * k;
          o[i + 2] += (226 - o[i + 2]) * k;
        }
    // Slime: a mask first, then shading from its own edges
    const m = new Uint8Array(W * H);
    for (let x = 0; x < W; x++) {
      const w = this.wet(x);
      if (!w) continue;
      const n = Math.round(w + Math.sin(t * 1.3 + x * 0.21) * 0.7),
        y0 = this.crest[x] - 1;
      for (let y = y0; y < y0 + n; y++) m[y * W + x] = 1;
    }
    for (const d of this.drips) {
      const l = d.l * (0.62 + 0.38 * Math.sin(t * d.v + d.p)) + 2,
        y0 = this.crest[d.x] - 1;
      for (let y = 0; y < l; y++) {
        const w = d.w + (l - y < 4 && l - y > 1 ? 1 : 0);
        for (let i = 0; i <= w; i++) {
          const X = d.x + i,
            Y = Math.round(y0 + y);
          if (X < W && Y < H) m[Y * W + X] = 1;
        }
      }
    }
    for (const d of this.drops)
      for (let j = 0; j < 3; j++) {
        const y = Math.round(d.y) - j;
        if (y >= 0 && y < H) m[y * W + d.x] = 1;
      }
    const s = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : m[y * W + x]);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (s(x, y)) {
          const c = !s(x, y - 1)
            ? [214, 255, 150]
            : !s(x - 1, y)
              ? [150, 240, 84]
              : !s(x + 1, y) || !s(x, y + 1)
                ? [26, 122, 58]
                : [82, 204, 62];
          o[i] = c[0];
          o[i + 1] = c[1];
          o[i + 2] = c[2];
          o[i + 3] = 255;
        } else if (s(x, y - 1) || s(x - 1, y) || s(x + 1, y) || s(x, y + 1)) {
          const k = f[y * W + x] ? 0.45 : 1;
          o[i] += (8 - o[i]) * k;
          o[i + 1] += (34 - o[i + 1]) * k;
          o[i + 2] += (28 - o[i + 2]) * k;
          o[i + 3] = 255;
        }
      }
    // The flame, with a dithered halo
    const fl = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.08;
    for (let y = -20; y < 12; y++)
      for (let x = -17; x <= 17; x++) {
        const X = FX + x,
          Y = FY + y;
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const i = (Y * W + X) * 4,
          r = Math.hypot(x, y + 3) / (15 * fl),
          v = (3 - y) / 13,
          sway = Math.sin(t * 6 - y * 0.45) * Math.max(0, v) * 1.7,
          wd = v < 0 ? 4.2 - (y - 3) * 1.4 : 4.6 * Math.pow(Math.max(0, 1 - v / fl), 0.75),
          e = Math.abs(x - sway) / Math.max(0.01, wd);
        if (y < 6 && e < 1 && wd > 0.4) {
          const c: C = e < 0.42 && v < 0.5 ? [255, 250, 214] : e < 0.7 && v < 0.75 ? [255, 206, 84] : [255, 128, 34];
          o[i] = c[0];
          o[i + 1] = c[1];
          o[i + 2] = c[2];
          o[i + 3] = 255;
        } else if (r < 1) {
          const k = (Math.floor((1 - r) * 5 + (((x + 40) % 2) * 2 + ((y + 40) % 2)) / 4) / 5) * 0.5;
          if (o[i + 3]) {
            o[i] += (255 - o[i]) * k * 0.7;
            o[i + 1] += (150 - o[i + 1]) * k * 0.6;
          } else if (k > 0) {
            o[i] = 255;
            o[i + 1] = 140;
            o[i + 2] = 40;
            o[i + 3] = k * 190;
          }
        }
      }
    this.x.putImageData(this.out, 0, 0);
  }
}
