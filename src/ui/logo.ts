/**
 * The logo: carved, gilded letters with candle wax running down them, and a flame burning inside the o as in a lantern.
 * The outlines come from the typeface Grenze Gotisch (SIL Open Font License) and are drawn as
 * shapes at whatever size the screen asks for, so nothing has to load before the title shows.
 */
import { vnoise } from '../engine/util';

/** All measures below are in the logo's own units, about a third of a pixel on a large screen. */
const BIG = {
  w: 312,
  h: 45,
  d: 'M12.7 5.5Q12.4 9 12.4 11.8Q12.3 14.7 12.4 17.3Q12.5 19.9 12.5 22.5Q12.5 24.1 12 25.1Q11.6 26.1 10.6 26.8Q9.7 27.5 8.3 28.3L8.4 28.6L24.7 29.5Q25.3 30.1 25.3 31.1L22.8 35.6Q18.8 35.1 16.2 34.7Q13.5 34.4 11.9 34.2Q10.2 34 9.3 33.9Q8.4 33.8 7.9 33.8Q7.3 33.8 6 34Q4.8 34.2 3.4 34.5Q2 34.8 0.7 35.1L0 34.6L0.7 30.5Q2.4 30 3.2 29.4Q4 28.8 4.2 27.8Q4.5 26.8 4.5 25.2Q4.5 24.2 4.4 22.7Q4.3 21.3 4.1 19.7Q4 18 3.8 16.4Q3.7 14.8 3.7 13.4Q3.7 12 3.7 11Q4.2 10 5.4 8.8Q6.5 7.5 8 6.3Q9.5 5.1 11 4.2ZM14.8 29.4V6Q14.8 5.5 15.1 4.3Q15.4 3.1 15.8 2L17.6 2.4V26.3Q17.6 26.7 17.3 27.5Q16.9 28.3 16.3 29.4ZM24.7 13.6H20.7L19.9 7.4Q19.5 7.2 18.9 7Q18.3 6.8 17.6 6.6Q17 6.5 16.4 6.5Q16.2 6.5 16 6.5Q15.7 6.5 15.5 6.5L15.8 2Q16.1 1.9 16.3 1.9Q16.5 1.9 16.7 1.9Q17.8 1.9 19.3 2.1Q20.8 2.3 22.4 2.5Q24 2.7 25.3 2.9ZM37.3 44.6Q37.1 44.6 36.7 43.9Q36.3 43.2 35.9 42.5Q35.6 41.8 35.6 41.6L37.9 34.8Q37.1 34.9 36.4 35Q35.8 35.1 35.7 35.1Q35.6 35.1 35 34.8Q34.5 34.5 34.5 34.5L29.3 14.8L27 14.2V11.1Q27 11.1 28 10.9Q29 10.8 30.4 10.5Q31.7 10.3 32.8 10.1Q33.9 10 34.1 10Q34.2 10 34.8 10.3Q35.4 10.7 36 11.2Q36.5 11.7 36.6 11.9L38.9 23.8L39.5 29H40.1L43.6 14.5L40.2 14V10.7Q40.2 10.7 41 10.6Q41.9 10.5 43.1 10.4Q44.3 10.3 45.5 10.2Q46.8 10.1 47.7 10Q48.6 10 48.8 10Q49 10 49.4 10.5Q49.8 11 50.1 11.6Q50.5 12.1 50.4 12.4L43.5 34.2L42.3 40L44.9 40.9L44.8 43.7Q44.8 43.7 43.8 43.9Q42.8 44 41.4 44.2Q40 44.4 38.8 44.5Q37.6 44.6 37.3 44.6ZM62 15.5V30.5L64 31.3V34.3Q62.4 34.6 60.9 34.9Q59.5 35.1 58.3 35.3Q57.2 35.5 56.8 35.5Q56.6 35.5 56 35Q55.4 34.6 54.9 34.1Q54.4 33.5 54.4 33.3V4.9L52.2 4.1V1.1Q53 1 54.2 0.8Q55.4 0.6 56.6 0.4Q57.9 0.3 58.8 0.1Q59.7 0 60 0Q60.2 0 60.6 0.4Q61.1 0.8 61.5 1.4Q62 1.9 62 2.1L61.6 15.5ZM70.7 35.5Q70.5 35.5 69.9 35.2Q69.4 34.9 68.9 34.5Q68.5 34.1 68.3 33.9L64 26.1V23.4Q65.4 23.1 66.3 22.4Q67.3 21.7 67.8 20.8Q68.3 19.9 68.3 18.9Q68.3 18.1 68.1 17.6Q67.8 17.2 67.4 16.9Q67 16.7 66.4 16.7Q66.3 16.7 65.6 17.1Q65 17.4 63.9 18.1Q62.9 18.8 61.5 19.6L61 15.5H62Q62.8 14.5 63.7 13.6Q64.5 12.6 65.3 11.8Q66 11 66.5 10.5Q67 10 67.2 10Q71.5 10 73.4 11.8Q75.4 13.7 75.4 17.1Q75.4 18.8 74.7 20.1Q74 21.5 73 22.6Q72 23.7 71 24.4L75 30.5L77.2 31.3V34.3Q76.6 34.5 75.6 34.7Q74.6 34.8 73.5 35Q72.4 35.2 71.6 35.4Q70.8 35.5 70.7 35.5ZM86.4 35.5Q85.9 35.5 85.2 34.9Q84.5 34.4 83.8 33.6Q83.1 32.8 82.6 32Q82.1 31.2 82.1 30.6V14.6H78.3V11.8L82.1 10.3L86.8 4.7Q87.4 4.7 88.1 5Q88.9 5.2 89.7 5.5V10.7H95V14.7H89.7V28.4Q89.7 29.6 90 30Q90.3 30.5 90.9 30.5L95.6 30.7V34.5Q94.4 34.6 93 34.8Q91.5 35 90.1 35.1Q88.8 35.2 87.7 35.4Q86.7 35.5 86.4 35.5ZM106.2 23.4Q106.2 25.8 106.8 27.2Q107.3 28.7 108.2 29.4Q109 30.1 110 30.1Q110.1 30.1 111 30.1Q111.9 30 113.2 29.9Q114.6 29.9 115.8 29.8Q117.1 29.8 117.9 29.7V32.9Q117.2 33.1 115.8 33.6Q114.4 34 112.9 34.5Q111.4 34.9 110.2 35.2Q109 35.5 108.6 35.5Q105.5 35.5 103.2 34.1Q100.9 32.8 99.7 30.3Q98.4 27.7 98.4 24.1Q98.4 21.6 98.8 19.3Q99.2 17 99.8 15.7Q100.3 15.1 101.6 14.2Q102.9 13.2 104.5 12.2Q106 11.3 107.3 10.6Q108.7 10 109.3 10Q112.3 10 114.5 11.1Q116.6 12.1 117.7 14.9Q118.8 17.8 118.7 23L103.3 24.6V21.5L111.4 20Q111.4 17.3 110.9 15.6Q110.4 14 109.2 13.8Q108.9 13.7 108.4 13.7Q107.9 13.6 107.6 13.8Q107 14.2 106.6 16.7Q106.2 19.2 106.2 23.4ZM129.4 35.5Q129.3 35.5 128.9 35.2Q128.4 34.9 128.4 34.9L123.1 14.8L120.9 14.2V11.1Q120.9 11.1 121.8 10.9Q122.8 10.8 124.2 10.5Q125.5 10.3 126.6 10.1Q127.7 10 127.9 10Q128.1 10 128.6 10.3Q129.2 10.7 129.8 11.2Q130.3 11.7 130.3 11.9L132.8 24L133.4 28.5H133.9L137.3 14.5L134 14V10.7Q134 10.7 134.8 10.6Q135.6 10.5 136.9 10.4Q138.1 10.3 139.4 10.2Q140.6 10.1 141.5 10Q142.4 10 142.6 10Q142.8 10 143.2 10.5Q143.6 11 143.9 11.6Q144.3 12.1 144.3 12.4L137.3 34.5Q137.3 34.5 136.6 34.6Q135.9 34.7 134.7 34.8Q133.6 35 132.4 35.1Q131.2 35.3 130.4 35.4Q129.6 35.5 129.4 35.5ZM159.3 35.5Q153.4 35.5 150.2 32.7Q146.9 29.9 146.9 23.9Q146.9 21.6 147.3 19.3Q147.7 17 148.3 15.8Q148.8 15.2 150.1 14.2Q151.4 13.3 153 12.3Q154.6 11.3 155.9 10.7Q157.3 10 157.8 10Q163.9 10 167 13Q170 16 170 21.5Q170 24.1 169.6 26.3Q169.2 28.6 168.7 29.8Q168.2 30.4 166.9 31.3Q165.6 32.3 164.1 33.2Q162.6 34.2 161.2 34.8Q159.9 35.5 159.3 35.5ZM159.4 31.6Q159.5 31.5 160 31.3Q160.5 31.2 160.9 31Q161.3 30.7 161.3 30.7Q161.6 29.5 161.8 27.5Q162 25.5 162 22.3Q162 20 161.6 18.1Q161.2 16.2 160.2 15Q159.3 13.8 157.6 13.8Q157.3 13.8 157 13.9Q156.7 13.9 156.3 14Q155.8 14.3 155.4 16.7Q155 19.1 155 23.1Q155 26.6 155.6 28.4Q156.3 30.2 157.3 30.9Q158.4 31.6 159.4 31.6ZM182.7 15.5V30.5L184.7 31.3V34.3Q183.2 34.6 181.7 34.9Q180.2 35.1 179.1 35.3Q177.9 35.5 177.6 35.5Q177.4 35.5 176.8 35Q176.2 34.6 175.7 34.1Q175.2 33.5 175.2 33.3V4.9L173 4.1V1.1Q173.8 1 175 0.8Q176.2 0.6 177.4 0.4Q178.6 0.3 179.5 0.1Q180.5 0 180.7 0Q180.9 0 181.4 0.4Q181.8 0.8 182.3 1.4Q182.7 1.9 182.7 2.1L182.3 15.5ZM191.4 35.5Q191.2 35.5 190.7 35.2Q190.2 34.9 189.7 34.5Q189.2 34.1 189.1 33.9L184.8 26.1V23.4Q186.1 23.1 187.1 22.4Q188 21.7 188.6 20.8Q189.1 19.9 189.1 18.9Q189.1 18.1 188.8 17.6Q188.6 17.2 188.2 16.9Q187.7 16.7 187.1 16.7Q187 16.7 186.4 17.1Q185.7 17.4 184.7 18.1Q183.6 18.8 182.3 19.6L181.7 15.5H182.7Q183.6 14.5 184.4 13.6Q185.3 12.6 186 11.8Q186.7 11 187.3 10.5Q187.8 10 187.9 10Q192.2 10 194.2 11.8Q196.1 13.7 196.1 17.1Q196.1 18.8 195.4 20.1Q194.8 21.5 193.8 22.6Q192.8 23.7 191.7 24.4L195.7 30.5L198 31.3V34.3Q197.3 34.5 196.3 34.7Q195.3 34.8 194.2 35Q193.2 35.2 192.4 35.4Q191.6 35.5 191.4 35.5ZM207.1 35.5Q206.7 35.5 206 34.9Q205.3 34.4 204.6 33.6Q203.8 32.8 203.4 32Q202.9 31.2 202.9 30.6V14.6H199.1V11.8L202.9 10.3L207.6 4.7Q208.1 4.7 208.9 5Q209.7 5.2 210.5 5.5V10.7H215.8V14.7H210.5V28.4Q210.5 29.6 210.8 30Q211 30.5 211.6 30.5L216.3 30.7V34.5Q215.2 34.6 213.7 34.8Q212.3 35 210.9 35.1Q209.5 35.2 208.5 35.4Q207.4 35.5 207.1 35.5ZM227 23.4Q227 25.8 227.5 27.2Q228.1 28.7 228.9 29.4Q229.8 30.1 230.8 30.1Q230.8 30.1 231.7 30.1Q232.7 30 234 29.9Q235.3 29.9 236.6 29.8Q237.9 29.8 238.6 29.7V32.9Q237.9 33.1 236.5 33.6Q235.2 34 233.7 34.5Q232.2 34.9 231 35.2Q229.8 35.5 229.3 35.5Q226.3 35.5 224 34.1Q221.7 32.8 220.4 30.3Q219.2 27.7 219.2 24.1Q219.2 21.6 219.6 19.3Q220 17 220.5 15.7Q221.1 15.1 222.4 14.2Q223.7 13.2 225.2 12.2Q226.8 11.3 228.1 10.6Q229.4 10 230 10Q233.1 10 235.2 11.1Q237.4 12.1 238.5 14.9Q239.5 17.8 239.4 23L224 24.6V21.5L232.1 20Q232.2 17.3 231.7 15.6Q231.2 14 230 13.8Q229.7 13.7 229.2 13.7Q228.6 13.6 228.4 13.8Q227.8 14.2 227.4 16.7Q227 19.2 227 23.4ZM247.2 35.5Q247 35.5 246.4 35Q245.8 34.6 245.3 34.1Q244.7 33.5 244.7 33.3V14.8L242.6 14.2V11.1Q242.6 11.1 243.6 10.9Q244.6 10.7 246 10.5Q247.3 10.3 248.5 10.1Q249.7 10 249.9 10Q250.1 10 250.6 10.4Q251.1 10.9 251.6 11.4Q252.1 12 252.1 12.2V14.5Q252.7 13.8 253.4 13Q254.1 12.2 254.7 11.5Q255.4 10.8 255.9 10.4Q256.3 10 256.5 10Q257.5 10 258.6 10.2Q259.8 10.4 260.3 10.6Q260.4 10.9 260.7 11.6Q261 12.4 261 13Q261 13.4 260.6 14.2Q260.3 15.1 259.9 15.9Q259.5 16.8 259.1 17.4Q258.7 18.1 258.6 18.1Q258.5 18 257.8 17.7Q257.2 17.4 256.5 17.2Q255.8 16.9 255.3 16.9Q255.1 16.9 254.8 17Q254.4 17.1 253.9 17.3Q253.4 17.5 253 17.6Q252.6 17.8 252.3 18V30L255.8 31V34.2Q255.8 34.2 255 34.3Q254.2 34.5 253 34.6Q251.8 34.8 250.6 35Q249.3 35.2 248.3 35.4Q247.4 35.5 247.2 35.5ZM267.4 35.5Q267.2 35.5 266.6 35Q266 34.6 265.5 34.1Q265 33.5 265 33.3V14.9L262.9 14.2V11.1Q262.9 11.1 263.9 10.9Q264.9 10.7 266.3 10.5Q267.7 10.3 268.9 10.1Q270.1 10 270.3 10Q270.5 10 271 10.4Q271.4 10.9 271.9 11.4Q272.3 11.9 272.3 12.1V13.5Q272.9 13 273.8 12.4Q274.6 11.8 275.4 11.2Q276.1 10.7 276.7 10.3Q277.2 10 277.4 10Q279.9 10 281.8 10.7Q283.6 11.4 284.6 13.2Q285.5 15 285.5 18.1V30.5L287.7 31.3V34.3Q287.7 34.3 286.7 34.5Q285.6 34.7 284.3 34.9Q282.9 35.1 281.8 35.3Q280.7 35.5 280.4 35.5Q280.2 35.5 279.6 35Q279 34.6 278.5 34.1Q278 33.5 278 33.3V18.2Q278 16.8 277.6 16.2Q277.2 15.6 276.7 15.5Q276.2 15.4 275.9 15.4Q275.8 15.4 275.2 15.6Q274.7 15.8 274 16.1Q273.3 16.4 272.6 16.7V30.5L274.7 31.3V34.3Q274.7 34.3 273.7 34.5Q272.7 34.7 271.3 34.9Q270 35.1 268.8 35.3Q267.7 35.5 267.4 35.5ZM298.8 23.4Q298.8 25.8 299.4 27.2Q299.9 28.7 300.8 29.4Q301.6 30.1 302.6 30.1Q302.7 30.1 303.6 30.1Q304.5 30 305.8 29.9Q307.2 29.9 308.4 29.8Q309.7 29.8 310.5 29.7V32.9Q309.8 33.1 308.4 33.6Q307 34 305.5 34.5Q304 34.9 302.8 35.2Q301.6 35.5 301.2 35.5Q298.1 35.5 295.8 34.1Q293.5 32.8 292.3 30.3Q291 27.7 291 24.1Q291 21.6 291.4 19.3Q291.8 17 292.4 15.7Q292.9 15.1 294.2 14.2Q295.5 13.2 297.1 12.2Q298.6 11.3 299.9 10.6Q301.3 10 301.9 10Q304.9 10 307.1 11.1Q309.2 12.1 310.3 14.9Q311.4 17.8 311.3 23L295.9 24.6V21.5L304 20Q304 17.3 303.5 15.6Q303 14 301.8 13.8Q301.5 13.7 301 13.7Q300.5 13.6 300.2 13.8Q299.6 14.2 299.2 16.7Q298.8 19.2 298.8 23.4Z',
};
const MX = 8,
  TOP = 12,
  W = BIG.w + MX * 2,
  H = TOP + BIG.h + 12,
  FX = MX + 158.4,
  FY = TOP + 26,
  /** Samples per unit when reading the outline of the letters. */
  Q = 2;

type C = readonly [number, number, number];
const mix = (a: C, b: C, t: number): C => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const GOLD: C[] = [
  [255, 248, 214],
  [255, 221, 128],
  [244, 172, 62],
  [205, 112, 34],
  [138, 62, 28],
];
const ramp = (t: number): C => {
  const k = Math.max(0, Math.min(3.999, t * 4)),
    i = Math.floor(k);
  return mix(GOLD[i], GOLD[i + 1], k - i);
};
const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};
const soft = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Squared distance to the nearest empty pixel along one line (Felzenszwalb and Huttenlocher). */
function sweep(f: Float32Array, at: number, step: number, n: number, v: Int32Array, z: Float32Array, g: Float32Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -1e9;
  z[1] = 1e9;
  for (let q = 0; q < n; q++) g[q] = f[at + q * step];
  for (let q = 1; q < n; q++) {
    let s = 0;
    for (;;) {
      s = (g[q] + q * q - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      if (s > z[k] || k === 0) break;
      k--;
    }
    if (s > z[k]) k++;
    v[k] = q;
    z[k] = k ? s : -1e9;
    z[k + 1] = 1e9;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    f[at + q * step] = (q - v[k]) ** 2 + g[v[k]];
  }
}

export class Logo {
  el = document.createElement('div');
  private c = document.createElement('canvas');
  private x: CanvasRenderingContext2D;
  private base = canvas(1, 1);
  private melt = canvas(1, 1);
  private big = new Path2D();
  /** Pixels per unit. */
  private k = 0;
  /** Top of the letters every 1/Q unit along the word, or 0. */
  private crest = new Float32Array(W * Q);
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
    this.el.setAttribute('aria-label', 'Lyktevokterne');
    this.el.append(this.c);
    this.x = this.c.getContext('2d')!;
    this.big.addPath(new Path2D(BIG.d), new DOMMatrix([1, 0, 0, 1, MX, TOP]));
    this.survey();
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  resize() {
    const r = devicePixelRatio || 1,
      tall = innerHeight > innerWidth * 1.1,
      room = Math.min(innerWidth * (tall ? 0.96 : 0.47), innerHeight),
      w = Math.round(room * r),
      k = Math.min(5, w / W);
    this.c.style.width = `${w / r}px`;
    this.c.style.height = `${((w / W) * H) / r}px`;
    if (Math.abs(k - this.k) < 0.01) return;
    this.k = k;
    this.c.width = Math.round(W * k);
    this.c.height = Math.round(H * k);
    this.melt = canvas(W * k, H * k);
    this.carve();
    this.paint();
  }

  /** Find where wax can lie and where it can drip from. */
  private survey() {
    const w = W * Q,
      h = H * Q,
      x = canvas(w, h).getContext('2d', { willReadFrequently: true })!;
    x.scale(Q, Q);
    x.fill(this.big);
    const d = x.getImageData(0, 0, w, h).data,
      on = (i: number, j: number) => j < h && d[(j * w + i) * 4 + 3] > 127;
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < h; j++)
        if (on(i, j)) {
          this.crest[i] = j / Q;
          break;
        }
      for (let j = h - 1; j > (TOP + 30) * Q; j--)
        if (on(i, j)) {
          this.foot.push([i / Q, j / Q]);
          break;
        }
    }
    for (let i = MX; i < W - MX; i++) {
      if (!this.wet(i) || Math.random() > 0.3 || this.drips.some((q) => Math.abs(q.x - i) < 6)) continue;
      this.drips.push({
        x: i,
        w: 1 + Math.random() * 0.9,
        l: 3 + Math.random() * 9,
        p: Math.random() * 9,
        v: 0.25 + Math.random() * 0.4,
      });
    }
  }

  /** Everything that stands still: outline, thickness and the chiselled gold. */
  private carve() {
    const k = this.k,
      c = (this.base = canvas(W * k, H * k)),
      x = c.getContext('2d')!,
      w = c.width,
      h = c.height,
      css = (a: C) => `rgb(${a.map(Math.round).join()})`;
    x.lineJoin = 'round';
    x.scale(k, k);
    const p = this.big,
      deep = 3;
    x.strokeStyle = x.fillStyle = '#0e0912';
    x.lineWidth = 2.4;
    for (let i = 0; i <= deep; i += 0.5) {
      x.save();
      x.translate(0, i);
      x.stroke(p);
      x.restore();
    }
    for (let i = deep; i > 0; i -= 0.25) {
      x.save();
      x.translate(0, i);
      x.fillStyle = css(mix([124, 54, 28], [48, 20, 22], i / deep));
      x.fill(p);
      x.restore();
    }

    // The face: distance to the edge gives a chiselled height, and its slope catches the light
    const m = canvas(w, h),
      y = m.getContext('2d', { willReadFrequently: true })!;
    y.scale(k, k);
    y.fill(this.big);
    const im = y.getImageData(0, 0, w, h),
      d = im.data,
      f = new Float32Array(w * h),
      n = Math.max(w, h),
      v = new Int32Array(n + 1),
      z = new Float32Array(n + 2),
      line = new Float32Array(n);
    for (let i = 0; i < f.length; i++) f[i] = d[i * 4 + 3] > 127 ? 1e6 : 0;
    for (let i = 0; i < w; i++) sweep(f, i, w, h, v, z, line);
    for (let j = 0; j < h; j++) sweep(f, j * w, 1, w, v, z, line);
    const R = 4.6;
    for (let i = 0; i < f.length; i++) {
      const q = Math.min(1, Math.sqrt(f[i]) / k / R);
      f[i] = (q + q * (1 - q) * 0.55) * R;
    }
    const s = Math.max(1, Math.round(k * 0.45));
    for (let j = s; j < h - s; j++)
      for (let i = s; i < w - s; i++) {
        const o = j * w + i;
        if (!d[o * 4 + 3]) continue;
        const X = i / k,
          Y = j / k,
          gx = ((f[o + s] - f[o - s]) * k) / s / 2,
          gy = ((f[o + s * w] - f[o - s * w]) * k) / s / 2,
          lit = gx * 0.5 + gy * 0.8,
          V = (Y - TOP - 5) / 36,
          grain = (vnoise(X * 0.5, Y * 0.22) - 0.5) * 0.14 + (vnoise(X * 2.1, Y * 0.8) - 0.5) * 0.07;
        // A soft bright line where polished metal mirrors the horizon
        const t = 0.24 + V * 0.42 - lit * 0.3 + grain + 0.16 * Math.exp(-(((V - 0.56) / 0.035) ** 2)) * soft(1, 2.5, f[o]),
          q = ramp(t),
          hot = soft(0.75, 1.1, lit) * 0.35;
        d[o * 4] = q[0] + (255 - q[0]) * hot;
        d[o * 4 + 1] = q[1] + (250 - q[1]) * hot;
        d[o * 4 + 2] = q[2] + (225 - q[2]) * hot;
      }
    y.putImageData(im, 0, 0);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(m, 0, 0);
  }
  /** Where the wax has settled, in units of thickness. */
  private wet(x: number) {
    if (!this.crest[Math.round(x * Q)]) return 0;
    const n = vnoise(x * 0.055 + 3.3, 2);
    return n < 0.57 ? 0 : Math.min(1, (n - 0.57) * 9) * (1 + vnoise(x * 0.3, 7) * 1.6);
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
    this.due = 1 / 30;
    if (this.dropT < 0 && this.foot.length) {
      this.dropT = 0.7 + Math.random() * 2.2;
      const f = this.foot[Math.floor(Math.random() * this.foot.length)];
      if (this.wet(f[0])) this.drops.push({ x: f[0], y: f[1] + 1, v: 0 });
    }
    this.drops = this.drops.filter((d) => d.y < H);
    this.paint();
  }

  /** The outline of all wax right now, as one shape. */
  private wax() {
    const t = this.t,
      p = new Path2D(),
      A = this.crest;
    // Pools along the tops, broken wherever a letter ends
    let run: [number, number, number][] = [];
    const close = () => {
      if (run.length > 3) {
        const n = run.length - 1;
        run.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
        for (let i = n; i >= 0; i--) p.lineTo(run[i][0], run[i][1] + run[i][2] * Math.min(1, Math.sqrt(Math.min(i, n - i) / 4)));
        p.closePath();
      }
      run = [];
    };
    for (let i = MX * Q; i < (W - MX) * Q; i++) {
      const x = i / Q,
        w = this.wet(x);
      if (!w || (run.length && Math.abs(A[i] - A[i - 1]) > 2)) close();
      if (w) run.push([x, A[i] - 0.9, w + 0.6 + Math.sin(t * 1.3 + x * 0.21) * 0.7]);
    }
    close();
    for (const d of this.drips) {
      const l = d.l * (0.62 + 0.38 * Math.sin(t * d.v + d.p)) + 2,
        y = A[Math.round(d.x * Q)] - 0.4,
        e = y + l,
        r = d.w * 1.12;
      // Wide where it leaves the pool, thin in the middle, a heavy bead at the end
      p.moveTo(d.x - d.w * 1.7, y);
      p.quadraticCurveTo(d.x - d.w * 0.6, y + 1.5, d.x - d.w * 0.62, y + l * 0.55);
      p.quadraticCurveTo(d.x - d.w * 0.62, e - r * 1.6, d.x - r, e - r * 0.4);
      p.arc(d.x, e - r * 0.4, r, Math.PI, 0, true);
      p.quadraticCurveTo(d.x + d.w * 0.62, e - r * 1.6, d.x + d.w * 0.62, y + l * 0.55);
      p.quadraticCurveTo(d.x + d.w * 0.6, y + 1.5, d.x + d.w * 1.7, y);
      p.closePath();
    }
    for (const d of this.drops) {
      p.moveTo(d.x, d.y - 3.4);
      p.quadraticCurveTo(d.x + 0.4, d.y - 1.6, d.x + 1.1, d.y - 0.4);
      p.arc(d.x, d.y, 1.15, -0.3, Math.PI + 0.3);
      p.quadraticCurveTo(d.x - 0.4, d.y - 1.6, d.x, d.y - 3.4);
      p.closePath();
    }
    return p;
  }

  private paint() {
    const x = this.x,
      k = this.k,
      t = this.t;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, this.c.width, this.c.height);
    x.drawImage(this.base, 0, 0);
    x.setTransform(k, 0, 0, k, 0, 0);
    // A glint runs across the gold now and then
    const g = ((t * 95) % 900) - 60;
    if (g < W + 60) {
      const b = x.createLinearGradient(g - 8, 0, g + 4, 8.4);
      b.addColorStop(0, '#fffce200');
      b.addColorStop(0.6, '#fffce2b0');
      b.addColorStop(1, '#fffce200');
      x.fillStyle = b;
      x.fill(this.big);
    }

    // Wax is shaded on its own layer: dark at the rim, bright where it faces up
    const p = this.wax(),
      s = this.melt.getContext('2d')!;
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.globalCompositeOperation = 'source-over';
    s.clearRect(0, 0, this.melt.width, this.melt.height);
    s.setTransform(k, 0, 0, k, 0, 0);
    s.lineJoin = 'round';
    s.fillStyle = s.strokeStyle = '#c08a4c';
    s.lineWidth = 0.5;
    s.fill(p);
    s.stroke(p);
    s.globalCompositeOperation = 'source-atop';
    for (const [dx, dy, c, lw] of [
      [-0.35, -0.5, '#f0d9a8', 0],
      [-0.6, -0.95, '#fff8e2', -1],
    ] as const) {
      s.save();
      s.translate(dx, dy);
      if (lw < 0) {
        s.strokeStyle = c;
        s.lineWidth = 0.55;
        s.translate(0.8, 1.25);
        s.stroke(p);
      } else {
        s.fillStyle = c;
        s.fill(p);
      }
      s.restore();
    }
    s.fillStyle = '#ffffff';
    for (const d of this.drips) {
      const l = d.l * (0.62 + 0.38 * Math.sin(t * d.v + d.p)) + 2;
      s.beginPath();
      s.ellipse(d.x - d.w * 0.35, this.crest[Math.round(d.x * Q)] + l - d.w * 1.5, d.w * 0.24, d.w * 0.42, 0.3, 0, 7);
      s.fill();
    }
    x.lineJoin = 'round';
    x.strokeStyle = '#2a1410b0';
    x.lineWidth = 1.7;
    x.stroke(p);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(this.melt, 0, 0);
    x.setTransform(k, 0, 0, k, 0, 0);

    // The flame and its glow
    const fl = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.08,
      R = 17 * fl,
      a = x.createRadialGradient(FX, FY - 3, 0, FX, FY - 3, R);
    a.addColorStop(0, '#ffa23c96');
    a.addColorStop(0.45, '#ff8c2840');
    a.addColorStop(1, '#ff8c2800');
    x.fillStyle = a;
    x.fillRect(FX - R, FY - 3 - R, R * 2, R * 2);
    for (const [r, tall, c] of [
      [4.7, 14.5, '#ff7a22'],
      [3.4, 10.5, '#ffca50'],
      [1.9, 6.4, '#fffad8'],
    ] as const) {
      const T = tall * fl,
        sway = (y: number) => Math.sin(t * 6 + y * 0.45) * (y / 13) * 1.7,
        y0 = FY + 5.4 - r;
      x.fillStyle = c;
      x.beginPath();
      x.moveTo(FX - r, y0);
      x.bezierCurveTo(FX - r + sway(3) * 0.5, y0 - T * 0.35, FX - r * 0.35 + sway(8), y0 - T * 0.5, FX + sway(T) * 1.3, y0 - T);
      x.bezierCurveTo(FX + r * 0.4 + sway(8), y0 - T * 0.6, FX + r + sway(3) * 0.5, y0 - T * 0.35, FX + r, y0);
      x.arc(FX, y0, r, 0, Math.PI);
      x.fill();
    }
  }
}
