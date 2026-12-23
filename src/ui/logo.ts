/**
 * The logo: carved, gilded letters with candle wax running down them, and a flame burning where the i has its dot.
 * The outlines come from the typeface Grenze Gotisch (SIL Open Font License) and are drawn as
 * shapes at whatever size the screen asks for, so nothing has to load before the title shows.
 */
import { vnoise } from '../engine/util';

/** All measures below are in the logo's own units, about a third of a pixel on a large screen. */
const BIG = {
  w: 267,
  h: 46,
  d: 'M12.1 5.4Q11.7 8.9 11.7 12Q11.7 15.1 11.8 17.9Q11.9 20.6 11.9 23.3Q11.9 25 11.4 26Q11 27 10.2 27.8Q9.3 28.5 8 29.3L8.1 29.6L24.7 30.5Q25.3 31.1 25.3 32L23 36.3Q19.2 35.8 16.6 35.4Q14 35.1 12.2 34.9Q10.5 34.7 9.5 34.6Q8.5 34.5 8 34.5Q7.3 34.5 6.1 34.7Q4.9 34.8 3.5 35.1Q2.1 35.4 0.7 35.7L0 35.2L0.6 31.5Q2.3 31.1 3.1 30.4Q4 29.8 4.3 28.8Q4.6 27.7 4.6 26.1Q4.6 25 4.5 23.5Q4.4 22 4.2 20.2Q4.1 18.5 4 16.7Q3.8 15 3.8 13.5Q3.7 12 3.8 10.9Q4.3 9.9 5.4 8.7Q6.4 7.4 7.7 6.2Q9.1 5 10.4 4.1ZM14.4 30.4V6.2Q14.4 5.7 14.8 4.5Q15.1 3.3 15.6 2L17.3 2.4V27.3Q17.3 27.6 16.9 28.5Q16.6 29.3 16 30.4ZM24.7 13.3H20.9L20.1 7.2Q19.6 7 18.9 6.8Q18.3 6.6 17.6 6.5Q16.9 6.3 16.3 6.3Q15.9 6.3 15.7 6.3Q15.4 6.3 15.2 6.4L15.6 2Q15.8 2 16 1.9Q16.2 1.9 16.4 1.9Q17.3 1.9 18.9 2.1Q20.4 2.2 22.2 2.4Q23.9 2.7 25.3 2.8ZM31.9 36.1Q31.7 36.1 31.1 35.6Q30.5 35.2 29.9 34.6Q29.4 34.1 29.4 33.9V14.8L27.3 14.1V11.3Q27.3 11.3 28.3 11.1Q29.2 10.9 30.5 10.8Q31.8 10.6 32.9 10.4Q34 10.2 34.3 10.2Q34.5 10.2 35 10.7Q35.5 11.1 36 11.7Q36.4 12.2 36.4 12.4V31.5L38.5 32.2V35Q38.5 35 37.6 35.2Q36.7 35.3 35.5 35.5Q34.3 35.7 33.2 35.9Q32.2 36.1 31.9 36.1ZM51.9 45.4Q50.6 45.4 48.9 45.2Q47.1 45 45.4 44.7Q43.6 44.3 42.4 44.1L41.2 39.1L47.9 33.5Q46.2 33.2 44.7 31.9Q43.2 30.6 42.3 28.4Q41.4 26.2 41.4 23.2Q41.4 21.3 41.8 19.2Q42.2 17.1 42.7 15.9Q43.1 15.3 44.4 14.4Q45.6 13.4 47 12.5Q48.5 11.5 49.6 10.8Q50.8 10.2 51.4 10.2Q51.7 10.2 52.7 10.4Q53.7 10.5 55.1 10.8Q56.5 11 57.9 11.3Q59.3 11.5 60.3 11.7Q61.4 11.9 61.6 11.9V36.7Q61.6 38 60.5 39.6Q59.4 41.1 57.8 42.4Q56.1 43.7 54.6 44.6Q53 45.4 51.9 45.4ZM53.5 42.2Q53.9 42.2 54.2 41.1Q54.5 40 54.7 38.4Q54.8 36.7 54.8 35.2V32.7L54.6 32.5Q53.8 33.2 52.8 34.2Q51.8 35.2 50.7 36.3Q49.6 37.4 48.7 38.3Q47.8 39.2 47.3 39.7V40.1Q47.7 40.3 48.5 40.6Q49.3 41 50.3 41.4Q51.3 41.7 52.1 42Q53 42.2 53.5 42.2ZM51.7 30Q51.9 30 52.3 29.7Q52.8 29.4 53.3 29.1Q53.9 28.7 54.3 28.4Q54.6 28.1 54.6 28.1V15.3Q54.3 15.2 53.4 14.8Q52.5 14.4 51.6 14Q50.8 13.7 50.5 13.9Q50 14 49.7 14.7Q49.4 15.3 49.2 16.5Q48.9 17.6 48.9 19.1Q48.8 20.6 48.8 22.6Q48.8 25.1 49.2 26.7Q49.7 28.4 50.4 29.2Q51.1 30 51.7 30ZM64.9 3.9V1Q64.9 1 65.6 0.9Q66.2 0.8 67.2 0.7Q68.2 0.5 69.3 0.4Q70.3 0.2 71.1 0.1Q71.9 0 72.1 0Q72.2 0 72.7 0.4Q73.2 0.9 73.7 1.4Q74.1 1.8 74.1 2.1L73.7 13.7L74.1 13.8Q74.7 13.3 75.6 12.7Q76.4 12 77.2 11.5Q77.9 10.9 78.5 10.6Q79 10.2 79.1 10.2Q81.7 10.2 83.6 11Q85.4 11.8 86.4 13.6Q87.4 15.4 87.4 18.7L87.3 33.6Q87.3 35.1 86.6 36.9Q85.9 38.7 84.5 40.4Q83.1 42 81.2 43.1L79.1 41.4Q79.8 39.6 80 38.2Q80.3 36.8 80.3 35.5Q80.3 34.2 80.3 32.8V18.8Q80.3 17.1 79.9 16.4Q79.4 15.7 78.8 15.5Q78.3 15.3 77.9 15.3Q77.8 15.3 77 15.7Q76.2 16 75.4 16.3Q74.6 16.7 74.1 16.9V31.4L76.1 32.2V35Q76.1 35 75.2 35.2Q74.3 35.3 73 35.6Q71.7 35.8 70.6 35.9Q69.6 36.1 69.3 36.1Q69.2 36.1 68.6 35.7Q68 35.2 67.5 34.7Q67 34.2 67 34V4.7ZM97.7 36.1Q97.2 36.1 96.5 35.6Q95.8 35 95.1 34.2Q94.4 33.4 93.9 32.7Q93.4 31.9 93.4 31.3V14.6H89.6V12L93.4 10.5L97.8 5.3Q98.3 5.2 99 5.5Q99.7 5.7 100.4 6.1V10.8H105.8V14.7H100.4V28.9Q100.4 30.4 100.7 30.8Q101 31.3 101.7 31.3L106.4 31.5V35Q105.3 35.2 104 35.4Q102.6 35.6 101.3 35.7Q99.9 35.9 99 36Q98 36.1 97.7 36.1ZM117 15.6 117 31.4 119 32.2V35Q117.4 35.3 116 35.5Q114.6 35.8 113.6 35.9Q112.6 36.1 112.2 36.1Q112.1 36.1 111.5 35.7Q110.9 35.2 110.5 34.7Q110 34.2 110 34V4.7L107.8 3.9V1Q108.6 0.9 109.7 0.7Q110.8 0.5 111.9 0.4Q113.1 0.2 113.9 0.1Q114.7 0 115 0Q115.2 0 115.7 0.4Q116.1 0.9 116.5 1.4Q117 1.8 117 2.1L116.6 15.6ZM126.3 36.1Q126.1 36.1 125.6 35.8Q125 35.4 124.5 35.1Q124.1 34.7 123.9 34.4L119 26.2V23.7Q120.4 23.3 121.5 22.6Q122.7 22 123.3 21Q123.9 20.1 123.9 18.9Q123.9 17.9 123.6 17.4Q123.2 16.9 122.8 16.6Q122.3 16.4 121.7 16.4Q121.5 16.4 120.8 16.8Q120 17.2 118.9 17.9Q117.8 18.6 116.4 19.5L116 15.6H117Q117.8 14.7 118.7 13.8Q119.6 12.8 120.3 12Q121.1 11.2 121.6 10.7Q122.2 10.2 122.3 10.2Q126.7 10.2 128.6 12.1Q130.6 13.9 130.6 17.3Q130.6 19 129.8 20.5Q129 22 127.9 23Q126.8 24.1 125.6 24.8L130.1 31.3L132.4 32.2V35Q131.8 35.2 130.8 35.3Q129.9 35.5 128.9 35.7Q127.9 35.9 127.2 36Q126.4 36.1 126.3 36.1ZM141.6 23.7Q141.6 26.4 142.2 28Q142.9 29.6 143.8 30.3Q144.8 31 145.7 31Q145.8 31 146.7 30.9Q147.6 30.9 148.9 30.8Q150.2 30.8 151.5 30.7Q152.7 30.7 153.5 30.7V33.7Q152.7 33.9 151.3 34.3Q150 34.7 148.5 35.1Q147.1 35.5 145.9 35.8Q144.8 36.1 144.3 36.1Q141.4 36.1 139.1 34.8Q136.9 33.4 135.6 30.8Q134.3 28.2 134.3 24.5Q134.3 21.9 134.7 19.6Q135.1 17.2 135.7 16Q136.1 15.4 137.4 14.4Q138.7 13.4 140.2 12.5Q141.7 11.5 143 10.9Q144.3 10.2 144.9 10.2Q148.1 10.2 150.2 11.3Q152.2 12.4 153.3 15.2Q154.4 18 154.3 23.4L138.7 25V22.1L147.4 20.5Q147.4 17.6 146.9 15.8Q146.3 14.1 144.8 13.9Q144.5 13.9 144 13.9Q143.4 13.9 143 14Q142.4 14.4 142 17Q141.6 19.6 141.6 23.7ZM164.6 23.7Q164.6 26.4 165.3 28Q165.9 29.6 166.9 30.3Q167.9 31 168.7 31Q168.8 31 169.7 30.9Q170.7 30.9 172 30.8Q173.3 30.8 174.5 30.7Q175.8 30.7 176.5 30.7V33.7Q175.7 33.9 174.4 34.3Q173 34.7 171.6 35.1Q170.1 35.5 169 35.8Q167.8 36.1 167.4 36.1Q164.4 36.1 162.2 34.8Q159.9 33.4 158.6 30.8Q157.3 28.2 157.3 24.5Q157.3 21.9 157.7 19.6Q158.2 17.2 158.7 16Q159.2 15.4 160.5 14.4Q161.7 13.4 163.2 12.5Q164.8 11.5 166.1 10.9Q167.4 10.2 168 10.2Q171.1 10.2 173.2 11.3Q175.3 12.4 176.4 15.2Q177.4 18 177.3 23.4L161.7 25V22.1L170.5 20.5Q170.5 17.6 169.9 15.8Q169.3 14.1 167.9 13.9Q167.5 13.9 167 13.9Q166.4 13.9 166.1 14Q165.5 14.4 165 17Q164.6 19.6 164.6 23.7ZM194 10.2Q196.6 10.2 198.6 11.6Q200.7 13 201.9 15.6Q203.1 18.3 203.1 22.1Q203.1 24.7 202.7 27Q202.3 29.2 201.7 30.4Q201.2 31 199.9 32Q198.7 32.9 197.2 33.8Q195.7 34.8 194.4 35.4Q193.1 36.1 192.5 36.1Q192.2 36.1 191.2 36Q190.2 35.8 189 35.7V40.6L191.3 41.5V44.4Q190.6 44.5 189.5 44.7Q188.3 44.9 187.1 45Q185.9 45.2 185 45.3Q184 45.4 183.8 45.4Q183.6 45.4 183.1 45Q182.6 44.6 182.2 44.1Q181.7 43.6 181.7 43.4L182.1 34.1V14.9L180 14.1V11.3Q180.6 11.2 181.6 11Q182.6 10.8 183.8 10.7Q184.9 10.5 185.7 10.3Q186.6 10.2 186.9 10.2Q187 10.2 187.5 10.7Q188 11.1 188.4 11.6Q188.9 12.1 188.9 12.3V13.9Q189.7 13.3 190.8 12.4Q192 11.5 192.9 10.9Q193.8 10.2 194 10.2ZM192.8 15.3Q192.7 15.3 192.1 15.6Q191.4 15.9 190.5 16.3Q189.7 16.7 189.1 17V31Q189.8 31.4 190.8 31.8Q191.8 32.1 192.7 32.3Q193.6 32.5 194 32.4Q194.5 32.2 194.8 31.2Q195.2 30.2 195.4 28.2Q195.5 26.1 195.5 22.9Q195.5 20.5 195.1 18.8Q194.7 17.1 194.1 16.2Q193.4 15.3 192.8 15.3ZM213.5 23.7Q213.5 26.4 214.2 28Q214.8 29.6 215.8 30.3Q216.8 31 217.7 31Q217.8 31 218.7 30.9Q219.6 30.9 220.9 30.8Q222.2 30.8 223.5 30.7Q224.7 30.7 225.5 30.7V33.7Q224.7 33.9 223.3 34.3Q221.9 34.7 220.5 35.1Q219.1 35.5 217.9 35.8Q216.7 36.1 216.3 36.1Q213.4 36.1 211.1 34.8Q208.8 33.4 207.6 30.8Q206.3 28.2 206.3 24.5Q206.3 21.9 206.7 19.6Q207.1 17.2 207.6 16Q208.1 15.4 209.4 14.4Q210.7 13.4 212.2 12.5Q213.7 11.5 215 10.9Q216.3 10.2 216.9 10.2Q220 10.2 222.1 11.3Q224.2 12.4 225.3 15.2Q226.4 18 226.3 23.4L210.7 25V22.1L219.4 20.5Q219.4 17.6 218.8 15.8Q218.3 14.1 216.8 13.9Q216.5 13.9 215.9 13.9Q215.4 13.9 215 14Q214.4 14.4 214 17Q213.5 19.6 213.5 23.7ZM233.3 36.1Q233.2 36.1 232.6 35.7Q232 35.2 231.5 34.7Q231 34.2 231 34V14.9L228.9 14.1V11.3Q228.9 11.3 229.9 11.1Q230.8 10.9 232 10.8Q233.3 10.6 234.4 10.4Q235.4 10.2 235.7 10.2Q235.9 10.2 236.4 10.7Q237 11.2 237.4 11.7Q237.9 12.2 237.9 12.4L237.8 14.7Q238.5 14 239.2 13.2Q239.9 12.4 240.6 11.7Q241.2 11.1 241.7 10.6Q242.2 10.2 242.3 10.2Q243.2 10.2 244.4 10.4Q245.6 10.7 246.1 10.9Q246.2 11.2 246.5 11.9Q246.7 12.6 246.7 13.2Q246.7 13.5 246.4 14.3Q246.1 15 245.7 15.8Q245.4 16.6 245 17.2Q244.7 17.8 244.5 17.8Q244.3 17.7 243.7 17.4Q243.1 17.2 242.5 16.9Q241.8 16.7 241.3 16.7Q241.1 16.7 240.7 16.8Q240.3 16.9 239.9 17.1Q239.4 17.3 238.9 17.5Q238.4 17.7 238.1 17.9V30.9L241.5 31.9V34.9Q241.5 34.9 240.7 35Q239.9 35.1 238.8 35.3Q237.7 35.5 236.5 35.7Q235.3 35.9 234.4 36Q233.5 36.1 233.3 36.1ZM259.3 36.1Q258.6 36.1 257.3 36Q255.9 36 254.2 35.9Q252.5 35.8 250.9 35.6Q249.3 35.5 248.2 35.4L248.3 26.8H251.8L252.9 31Q253.8 31.3 254.9 31.6Q256 31.9 257 32.1Q258 32.2 258.5 32.2Q258.9 32.2 259.1 31.9Q259.4 31.5 259.6 31Q259.7 30.5 259.7 30Q259.7 29.1 259.1 28.4Q258.5 27.8 257.3 27.1Q256.1 26.4 254.4 25.4Q252 24.1 250.6 23Q249.3 21.8 248.8 20.6Q248.3 19.5 248.3 17.9Q248.3 17.2 248.4 16.5Q248.4 15.8 248.7 15.2Q249.2 14.5 250 13.7Q250.9 12.8 251.9 12Q252.9 11.3 253.8 10.7Q254.7 10.2 255.2 10.2Q255.9 10.2 257.2 10.2Q258.5 10.3 260 10.4Q261.6 10.4 262.9 10.5Q264.3 10.6 265.2 10.7L265 18H261.1L260.7 15.1Q260.5 15 259.7 14.8Q259 14.6 258 14.5Q257.1 14.4 256.3 14.2Q255.5 14.1 255.2 14.1Q254.9 14.1 254.7 14.3Q254.5 14.5 254.4 14.9Q254.4 15.2 254.4 15.7Q254.4 16.6 255.1 17.4Q255.8 18.2 256.8 18.7Q257.8 19.3 258.5 19.8Q259.7 20.4 261 21.2Q262.4 22.1 263.6 23Q264.9 23.8 265.7 24.9Q266.4 26 266.4 27.3Q266.4 27.9 266.4 28.8Q266.3 29.6 266 30.3Q265.6 31 264.8 32Q263.9 33 262.9 33.9Q261.9 34.8 261 35.5Q260 36.1 259.3 36.1Z',
};
const MX = 8,
  TOP = 16,
  W = BIG.w + MX * 2,
  H = TOP + BIG.h + 12,
  FX = MX + 33.0,
  FY = TOP + 2.4,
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
    this.el.setAttribute('aria-label', 'Lightkeepers');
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
