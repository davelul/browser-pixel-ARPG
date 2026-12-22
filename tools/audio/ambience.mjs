/** What each place sounds like when nobody fights. Loops that fold into themselves, so there is no seam. */
import * as I from './inst.mjs';
import { SR, SVF, TAU, filt, fold, gain, limit, lufs, mix, mix2, reverb, rng, secs, stereo } from './dsp.mjs';

const LEN = 26,
  TAIL = 6;
class Bed {
  constructor(id) {
    this.r = rng('amb' + id);
    this.b = stereo(secs(LEN + TAIL));
    this.w = stereo(secs(LEN + TAIL));
  }
  put(at, buf, v, pan = 0, wet = 0.3) {
    mix2(this.b, buf, secs(at), v, pan);
    if (wet) mix2(this.w, buf, secs(at), v * wet, pan);
  }
  /** Endless filtered noise. Its swells are whole cycles per loop and its ends are cross-faded. */
  air(
    v,
    f,
    {
      q = 0.7,
      type = 'bp',
      swell = [
        [1, 0.3],
        [3, 0.2],
      ],
      depth = 0.35,
      colour = 0,
    } = {},
  ) {
    const X = secs(2),
      n = secs(LEN);
    for (let c = 0; c < 2; c++) {
      const s = new SVF(f, q),
        ph = swell.map(() => this.r() * TAU),
        o = new Float32Array(n + X);
      let br = 0,
        m = 0;
      for (let i = 0; i < n + X; i++) {
        const u = i / n;
        if ((i & 31) === 0) {
          m = 0;
          swell.forEach(([k, a], j) => (m += a * Math.sin(TAU * k * u + ph[j] + c * 0.7)));
          s.set(f * 2 ** (m * depth * 3));
        }
        const w = this.r() * 2 - 1;
        br += (w - br) * 0.05;
        o[i] = s[type](w + (br * 5 - w) * colour) * v * Math.max(0.05, 1 + m * 1.6);
      }
      for (let i = 0; i < n; i++) {
        const a = i < X ? Math.sin(((i / X) * Math.PI) / 2) : 1,
          b = i < X ? Math.cos(((i / X) * Math.PI) / 2) : 0;
        this.b[c][i] += o[i] * a + (b ? o[n + i] * b : 0);
      }
    }
  }
  /** Scatter `n` events over the loop. */
  each(n, fn) {
    for (let k = 0; k < n; k++) fn(((k + this.r()) / n) * LEN, k);
  }
  done(level, room) {
    const w = reverb(this.w, room);
    this.b.forEach((b, k) => mix(b, w[k]));
    this.b.forEach((b) => filt(b, 'hp', 40));
    const f = fold(this.b, secs(LEN));
    gain(f, 10 ** ((level - lufs(f)) / 20));
    return limit(f, 0.7, true);
  }
}
/** A bird phrase: quick sweeps of a near-pure tone. */
function bird(r, { f = 3200, n = 4, gap = 0.09, d = 0.07, bend = 1.25, trill = 0 }) {
  const o = new Float32Array(secs(n * gap + d + 0.05));
  for (let k = 0; k < n; k++) {
    const f0 = f * r.in(0.92, 1.1),
      f1 = f0 * (r() < 0.5 ? bend : 1 / bend),
      L = secs(d * r.in(0.7, 1.2)),
      at = secs(k * gap * r.in(0.95, 1.05));
    let ph = 0;
    for (let i = 0; i < L && at + i < o.length; i++) {
      const u = i / L;
      ph += (f0 * (f1 / f0) ** u * (1 + trill * Math.sin(TAU * 38 * (i / SR)))) / SR;
      o[at + i] += (Math.sin(TAU * ph) + 0.12 * Math.sin(TAU * 2 * ph)) * Math.sin(Math.PI * u) ** 1.3;
    }
  }
  return o;
}
function owl(r) {
  const o = new Float32Array(secs(2.4));
  for (const [t, d, v] of [
    [0, 0.35, 0.8],
    [0.75, 0.14, 0.5],
    [0.95, 0.14, 0.6],
    [1.15, 0.7, 1],
  ])
    mix(o, I.flute(r.in(338, 346), d, 0.5, r, { wood: 1, breath: 0.8 }), secs(t), v);
  return o;
}
function crow(r) {
  const o = new Float32Array(secs(1.6)),
    n = r.pick([2, 3]);
  for (let k = 0; k < n; k++) {
    const L = secs(0.3),
      s = new SVF(1250, 3),
      s2 = new SVF(2300, 4);
    let ph = 0;
    for (let i = 0; i < L; i++) {
      const u = i / L;
      ph += (430 * (1 + 0.25 * Math.sin(Math.PI * u)) * (1 + r.in(-0.25, 0.25))) / SR;
      const x = (ph % 1) * 2 - 1;
      o[secs(k * 0.43) + i] += (s.bp(x) + 0.7 * s2.bp(x)) * Math.sin(Math.PI * Math.min(1, u * 1.1)) ** 0.7;
    }
  }
  return o;
}
function frog(r, f, n) {
  const o = new Float32Array(secs(n * 0.052 + 0.2));
  for (let k = 0; k < n; k++)
    mix(
      o,
      I.modal(
        f * (1 + k * 0.006),
        [
          [1, 1, 0.05],
          [2.1, 0.7, 0.04],
          [3.3, 0.3, 0.03],
        ],
        0.9,
        r,
        { click: 0.1 },
      ),
      secs(k * 0.052),
      0.5 + (0.5 * k) / n,
    );
  return o;
}
function drip(r, f = 900) {
  const L = secs(0.16),
    o = new Float32Array(L);
  let ph = 0;
  for (let i = 0; i < L; i++) {
    const t = i / SR;
    ph += (f * (1 + 0.9 * Math.min(1, t / 0.05))) / SR;
    o[i] = Math.sin(TAU * ph) * Math.exp(-t / 0.028) * Math.min(1, i / 60);
  }
  return o;
}
function crackle(B, n, v, pan) {
  B.each(n, (t) =>
    B.put(
      t,
      I.burst(1, B.r, { f: B.r.in(1500, 7000), q: 1.5, att: 0.0005, dec: B.r.in(0.001, 0.006), len: 0.04 }),
      v * B.r() ** 2.5,
      pan + B.r.in(-0.15, 0.15),
      0.08,
    ),
  );
}
function crickets(B, n, v, f = 4300) {
  B.each(n, (t) => {
    const o = new Float32Array(secs(0.5)),
      ff = f * B.r.in(0.97, 1.03);
    for (let i = 0; i < o.length; i++) {
      const s = i / SR,
        k = (s * 26) % 1;
      o[i] = Math.sin(TAU * ff * s) * (k < 0.5 ? Math.sin(TAU * k) : 0) * Math.sin((Math.PI * i) / o.length);
    }
    B.put(t, o, v * B.r.in(0.5, 1), B.r.in(-0.9, 0.9), 0.1);
  });
}
/** People talking a street away: formants without words. */
function murmur(B, n, v) {
  B.each(n, (t) => {
    const base = B.r.pick([105, 122, 138, 190, 215]),
      syl = 3 + Math.floor(B.r() * 7),
      pan = B.r.in(-0.8, 0.8);
    let at = t;
    for (let k = 0; k < syl; k++) {
      const d = B.r.in(0.09, 0.2),
        L = secs(d),
        o = new Float32Array(L),
        a = new SVF(B.r.in(300, 750), 6),
        b = new SVF(B.r.in(900, 2100), 7);
      let ph = B.r();
      const f = base * B.r.in(0.88, 1.2);
      for (let i = 0; i < L; i++) {
        ph += (f * (1 - (0.12 * i) / L)) / SR;
        const x = ((ph % 1) * 2 - 1) * 0.6;
        o[i] = (a.bp(x) + b.bp(x) * 0.45) * Math.sin((Math.PI * i) / L);
      }
      B.put(at, filt(o, 'lp', 1500), v, pan, 0.5);
      at += d * B.r.in(0.9, 1.4);
    }
  });
}
const BIRDS = [
  { f: 3300, n: 5, gap: 0.1, d: 0.07, bend: 1.3 },
  { f: 4700, n: 9, gap: 0.055, d: 0.04, bend: 1.12 },
  { f: 2500, n: 3, gap: 0.19, d: 0.15, bend: 1.18 },
  { f: 3900, n: 2, gap: 0.25, d: 0.2, bend: 1.08, trill: 0.05 },
  { f: 5400, n: 6, gap: 0.075, d: 0.05, bend: 1.4 },
];

export const AMBIENCE = {
  title() {
    const B = new Bed('title');
    B.air(0.5, 420, { colour: 0.5 });
    B.air(0.1, 2600);
    B.air(0.35, 300, {
      swell: [
        [7, 0.45],
        [5, 0.2],
      ],
      colour: 0.4,
    });
    crackle(B, 330, 1.1, 0.25);
    B.air(0.12, 500, {
      swell: [
        [11, 0.2],
        [17, 0.2],
      ],
    });
    crickets(B, 20, 0.05);
    B.put(5, owl(B.r), 0.22, -0.6, 1.2);
    B.put(17.5, owl(B.r), 0.13, 0.7, 1.4);
    B.each(9, (t) => B.put(t, drip(B.r, B.r.in(420, 800)), 0.07, B.r.in(-0.6, 0.6), 0.6));
    return B.done(-31, { t60: 3, damp: 3000 });
  },
  town() {
    const B = new Bed('town');
    B.air(0.12, 500, { colour: 0.5 });
    B.air(0.2, 2300, {
      swell: [
        [13, 0.08],
        [9, 0.08],
      ],
      q: 0.6,
    });
    B.each(230, (t) => B.put(t, drip(B.r, B.r.in(600, 1900)), 0.09 * B.r(), B.r.in(-0.3, 0.3), 0.2));
    murmur(B, 34, 0.34);
    crackle(B, 160, 0.6, -0.5);
    B.each(8, (t) => B.put(t, bird(B.r, B.r.pick(BIRDS)), 0.05, B.r.in(-0.9, 0.9), 1));
    B.put(9.5, I.anvil(784, 0, 0.6, B.r), 0.05, 0.7, 2);
    B.put(10.1, I.anvil(784, 0, 0.5, B.r), 0.04, 0.7, 2);
    B.put(21, I.wood(0.7, B.r, 300), 0.1, -0.7, 1);
    return B.done(-32, { t60: 1.6, damp: 3500 });
  },
  sol() {
    const B = new Bed('sol');
    B.air(0.4, 700, { colour: 0.3 });
    B.air(0.22, 3800, {
      swell: [
        [2, 0.3],
        [5, 0.2],
      ],
    });
    B.each(26, (t) => B.put(t, bird(B.r, B.r.pick(BIRDS)), B.r.in(0.05, 0.2), B.r.in(-0.95, 0.95), 0.9));
    crickets(B, 12, 0.03, 5600);
    return B.done(-32, { t60: 2.2, damp: 4500 });
  },
  sopp() {
    const B = new Bed('sopp');
    B.air(0.35, 320, { colour: 0.5 });
    B.air(0.06, 2400);
    B.each(17, (t) =>
      B.put(t, frog(B.r, B.r.pick([170, 215, 330, 520]), 3 + Math.floor(B.r() * 9)), B.r.in(0.06, 0.24), B.r.in(-0.9, 0.9), 0.7),
    );
    B.each(40, (t) => B.put(t, drip(B.r, B.r.in(350, 1500)), B.r.in(0.05, 0.25), B.r.in(-0.8, 0.8), 0.9));
    B.each(12, (t) => {
      for (let k = 0; k < 7; k++) B.put(t + k * B.r.in(0.04, 0.09), drip(B.r, B.r.in(180, 420)), 0.16, B.r.in(-0.5, 0.5), 0.4);
    });
    crickets(B, 34, 0.045, 3700);
    return B.done(-32, { t60: 2.8, damp: 3000 });
  },
  grav() {
    const B = new Bed('grav');
    B.air(0.6, 380, {
      q: 2.2,
      swell: [
        [2, 0.35],
        [3, 0.3],
      ],
      depth: 0.5,
      colour: 0.2,
    });
    B.air(0.35, 760, {
      q: 4,
      swell: [
        [1, 0.4],
        [4, 0.3],
      ],
      depth: 0.4,
    });
    B.put(4, crow(B.r), 0.16, 0.7, 1.4);
    B.put(15.5, crow(B.r), 0.1, -0.8, 1.6);
    B.put(20, owl(B.r), 0.12, 0.3, 1.6);
    B.each(3, (t) => {
      for (let k = 0; k < 16; k++)
        B.put(t + k * 0.05 + B.r() * 0.02, I.burst(1, B.r, { f: 420 + 60 * Math.sin(k * 0.5), q: 7, dec: 0.012 }), 0.12, -0.4, 1);
    });
    return B.done(-32, { t60: 4, damp: 2800 });
  },
  gloed() {
    const B = new Bed('gloed');
    B.air(1.1, 95, { type: 'lp', colour: 0.8 });
    B.air(0.35, 480, {
      swell: [
        [4, 0.3],
        [7, 0.25],
      ],
      colour: 0.4,
    });
    crackle(B, 420, 0.8, 0);
    B.each(44, (t) =>
      B.put(t, I.skin(B.r.in(70, 150), 0.5, B.r, { len: 0.25, slap: 0.05, drop: -0.35 }), B.r.in(0.1, 0.4), B.r.in(-0.8, 0.8), 0.4),
    );
    B.each(5, (t) => B.put(t, I.burst(1, B.r, { f: 4200, q: 0.6, att: 0.15, dec: 0.4 }), 0.09, B.r.in(-0.9, 0.9), 0.8));
    B.each(4, (t) => B.put(t, I.anvil(B.r.in(380, 620), 0, 0.6, B.r), 0.07, B.r.in(-0.9, 0.9), 2.4));
    return B.done(-31, { t60: 3.4, damp: 2600 });
  },
  frost() {
    const B = new Bed('frost');
    B.air(0.75, 520, {
      q: 2.4,
      swell: [
        [2, 0.4],
        [3, 0.3],
      ],
      depth: 0.5,
    });
    B.air(0.2, 2600, {
      q: 2,
      swell: [
        [1, 0.4],
        [5, 0.25],
      ],
      depth: 0.4,
    });
    B.each(5, (t) => B.put(t, I.burst(1, B.r, { f: B.r.in(500, 1100), q: 9, dec: 0.09 }), 0.14, B.r.in(-0.8, 0.8), 1.6));
    B.each(14, (t) => B.put(t, I.celesta(B.r.pick([1976, 2349, 2637, 3136]), 0, 0.4, B.r), 0.025, B.r.in(-0.9, 0.9), 2));
    B.put(11, owl(B.r), 0.08, -0.6, 2);
    return B.done(-32, { t60: 4.2, damp: 5200 });
  },
  hav() {
    const B = new Bed('hav');
    B.air(1.2, 150, {
      type: 'lp',
      colour: 0.8,
      swell: [
        [4, 0.4],
        [7, 0.25],
      ],
    });
    B.air(0.25, 640, {
      q: 1.4,
      swell: [
        [4, 0.4],
        [5, 0.3],
      ],
    });
    B.each(22, (t) => {
      const n = 3 + Math.floor(B.r() * 7),
        f = B.r.in(240, 700),
        p = B.r.in(-0.8, 0.8);
      for (let k = 0; k < n; k++) B.put(t + k * B.r.in(0.05, 0.1), drip(B.r, f * (1 + k * 0.09)), B.r.in(0.08, 0.2), p, 0.8);
    });
    B.each(3, (t) => B.put(t, I.glass(B.r.pick([220, 262, 330]), 2.5, 0.5, B.r, { att: 1, rel: 2 }), 0.05, B.r.in(-0.7, 0.7), 2.4));
    return B.done(-32, { t60: 4.6, damp: 2200 });
  },
  sand() {
    const B = new Bed('sand');
    B.air(0.7, 900, {
      q: 1.3,
      swell: [
        [1, 0.45],
        [3, 0.35],
      ],
      depth: 0.5,
    });
    B.air(0.3, 4600, {
      swell: [
        [1, 0.5],
        [4, 0.3],
      ],
    });
    crickets(B, 10, 0.025, 4900);
    B.put(6, crow(B.r), 0.07, 0.8, 1.2);
    B.put(19, crow(B.r), 0.05, -0.7, 1.4);
    return B.done(-33, { t60: 1.8, damp: 4200 });
  },
  storm() {
    const B = new Bed('storm');
    B.air(1.1, 420, {
      q: 1.8,
      swell: [
        [2, 0.45],
        [5, 0.35],
      ],
      depth: 0.5,
      colour: 0.3,
    });
    B.air(0.4, 1500, {
      q: 3.2,
      swell: [
        [3, 0.4],
        [4, 0.3],
      ],
      depth: 0.5,
    });
    for (const [t, p] of [
      [3.5, -0.6],
      [12, 0.5],
      [20.5, 0.1],
    ])
      for (let k = 0; k < 9; k++)
        B.put(
          t + k * B.r.in(0.12, 0.3),
          I.skin(B.r.in(34, 60), 0.6, B.r, { len: 1.8, slap: 0.02, drop: 0.2 }),
          0.5 * (1 - k / 11),
          p + B.r.in(-0.2, 0.2),
          1.4,
        );
    B.each(9, (t) => B.put(t, I.jingle(0.4, B.r), 0.03, B.r.in(-0.8, 0.8), 1));
    return B.done(-31, { t60: 3.6, damp: 3200 });
  },
  krone() {
    const B = new Bed('krone');
    B.air(0.8, 130, {
      type: 'lp',
      colour: 0.7,
      swell: [
        [1, 0.35],
        [2, 0.3],
      ],
    });
    B.air(0.25, 620, {
      q: 4.5,
      swell: [
        [2, 0.4],
        [3, 0.3],
      ],
      depth: 0.4,
    });
    crackle(B, 90, 0.35, 0.5);
    B.each(4, (t) => {
      // steps in armour, somewhere above
      const p = B.r.in(-0.8, 0.8);
      for (let k = 0; k < 4; k++) B.put(t + k * 0.62, I.anvil(B.r.in(260, 330), 0, 0.25, B.r), 0.03, p + k * 0.08, 3);
    });
    B.put(9, I.tower(98, 4, 0.5, B.r), 0.06, 0.4, 2.5);
    return B.done(-32, { t60: 5, damp: 3000 });
  },
  avgrunn() {
    const B = new Bed('avgrunn');
    B.air(1, 80, {
      type: 'lp',
      colour: 0.8,
      swell: [
        [1, 0.3],
        [2, 0.3],
      ],
    });
    B.air(0.4, 520, {
      q: 5,
      swell: [
        [1, 0.4],
        [3, 0.3],
      ],
      depth: 0.6,
    });
    B.air(0.16, 1700, {
      q: 6,
      swell: [
        [2, 0.4],
        [5, 0.25],
      ],
      depth: 0.4,
    });
    B.each(14, (t) =>
      B.put(
        t,
        I.modal(
          B.r.in(1600, 4200),
          [
            [1, 1, 0.7],
            [2.4, 0.4, 0.4],
          ],
          0.6,
          B.r,
          { click: 0 },
        ),
        B.r.in(0.02, 0.07),
        B.r.in(-0.9, 0.9),
        2,
      ),
    );
    B.each(10, (t) => {
      const syl = 4 + Math.floor(B.r() * 5),
        p = B.r.in(-0.9, 0.9);
      for (let k = 0; k < syl; k++)
        B.put(t + k * 0.13 * B.r.in(0.8, 1.2), I.burst(1, B.r, { f: B.r.in(900, 3400), q: 3, att: 0.03, dec: 0.035 }), 0.09, p, 1.5);
    });
    B.put(7, I.odaiko(0.6, B.r), 0.35, -0.3, 1.5);
    B.put(19, I.odaiko(0.5, B.r), 0.25, 0.4, 1.8);
    return B.done(-31, { t60: 6, damp: 2600 });
  },
};
