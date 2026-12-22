/** Small offline DSP kit. Buffers are Float32Array at 44.1 kHz; stereo is a pair [L, R]. */
export const SR = 44100;
export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const secs = (s) => Math.max(1, Math.round(s * SR));

export function rng(seed) {
  let a = 0;
  for (const ch of String(seed)) a = Math.imul(a ^ ch.charCodeAt(0), 0x9e3779b1) >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.in = (a, b) => a + (b - a) * r();
  r.gauss = () => (r() + r() + r() + r() - 2) * 0.87;
  r.pick = (l) => l[Math.floor(r() * l.length)];
  return r;
}

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "F#4" to a MIDI number. */
export function midi(n) {
  if (typeof n === 'number') return n;
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
  if (!m) throw Error('note ' + n);
  return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1);
}
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);

/** Breakpoints [[t, v], ...]. `exp` interpolates in the log domain, which is how pitch and loudness are heard. */
export function curve(pts, exp = false) {
  if (typeof pts === 'number') return () => pts;
  let i = 0;
  return (t) => {
    while (i < pts.length - 2 && t >= pts[i + 1][0]) i++;
    while (i > 0 && t < pts[i][0]) i--;
    const [t0, a] = pts[i],
      [t1, b] = pts[Math.min(i + 1, pts.length - 1)];
    if (t <= t0 || t1 === t0) return a;
    if (t >= t1) return b;
    const u = (t - t0) / (t1 - t0);
    return exp ? Math.max(a, 1e-5) * (Math.max(b, 1e-5) / Math.max(a, 1e-5)) ** u : a + (b - a) * u;
  };
}

/** State-variable filter that stays stable while its cutoff moves. */
export class SVF {
  constructor(f = 1000, q = 0.707) {
    this.a = this.b = 0;
    this.set(f, q);
  }
  set(f, q = this.q) {
    this.q = q;
    const g = Math.tan((Math.PI * clamp(f, 10, SR * 0.46)) / SR),
      k = 1 / q;
    this.k = k;
    this.a1 = 1 / (1 + g * (g + k));
    this.a2 = g * this.a1;
    this.a3 = g * this.a2;
  }
  run(x) {
    const v3 = x - this.b,
      v1 = this.a1 * this.a + this.a2 * v3,
      v2 = this.b + this.a2 * this.a + this.a3 * v3;
    this.a = 2 * v1 - this.a;
    this.b = 2 * v2 - this.b;
    this.v1 = v1;
    this.v2 = v2;
    this.x = x;
    return v2;
  }
  lp(x) {
    return this.run(x);
  }
  /** Peak gain 1 whatever the Q. */
  bp(x) {
    this.run(x);
    return this.v1 * this.k;
  }
  hp(x) {
    this.run(x);
    return x - this.k * this.v1 - this.v2;
  }
}
/** Bell EQ on top of the same filter: gain in dB. */
export function eq(buf, f, q, db) {
  const s = new SVF(f, q),
    g = 10 ** (db / 20) - 1;
  for (let i = 0; i < buf.length; i++) buf[i] += g * s.bp(buf[i]);
  return buf;
}
export function filt(buf, type, f, q = 0.707) {
  const s = new SVF(f, q);
  for (let i = 0; i < buf.length; i++) buf[i] = s[type](buf[i]);
  return buf;
}

/** Band-limited wave tables, one per number of harmonics that fit under 17 kHz. */
const TB = 2048,
  tables = new Map();
export function table(kind, f) {
  let n = clamp(Math.floor(17000 / f), 1, 400);
  if (n > 24) n = Math.floor(n / 8) * 8;
  const key = kind + n;
  let t = tables.get(key);
  if (t) return t;
  t = new Float32Array(TB + 1);
  const amp = {
    saw: (k) => 1 / k,
    square: (k) => (k % 2 ? 1 / k : 0),
    glottal: (k) => 1 / k ** 1.45,
    reed: (k) => (k % 2 ? 1 / k ** 1.1 : 0.12 / k),
    pulse: (k) => Math.sin(k * Math.PI * 0.18) / k,
  }[kind];
  for (let k = 1; k <= n; k++) {
    const a = amp(k) * 0.6;
    if (a) for (let i = 0; i <= TB; i++) t[i] += a * Math.sin((TAU * ((k * i) % TB)) / TB);
  }
  tables.set(key, t);
  return t;
}
export const look = (t, ph) => {
  const x = ph * TB,
    i = x | 0;
  return t[i] + (t[i + 1] - t[i]) * (x - i);
};

export function mix(dst, src, at = 0, g = 1) {
  at = Math.round(at);
  const n = Math.min(src.length, dst.length - at);
  for (let i = Math.max(0, -at); i < n; i++) dst[at + i] += src[i] * g;
  return dst;
}
export const stereo = (n) => [new Float32Array(n), new Float32Array(n)];
export function mix2(dst, src, at, g = 1, pan = 0) {
  const st = src.length === 2 && src[0].length !== undefined,
    a = ((pan + 1) * Math.PI) / 4,
    l = Math.cos(a) * Math.SQRT2,
    r = Math.sin(a) * Math.SQRT2;
  mix(dst[0], st ? src[0] : src, at, g * l);
  mix(dst[1], st ? src[1] : src, at, g * r);
}

/**
 * Sixteen-line feedback delay network with moving delay taps. Dense and free of the metallic ring a small one has.
 * Returns only the wet signal.
 */
export function reverb([inL, inR], { t60 = 2.2, damp = 5500, low = 180, size = 1, pre = 0.018, mod = 1 } = {}) {
  const n = inL.length,
    out = stereo(n),
    base = [1031, 1151, 1283, 1399, 1543, 1667, 1801, 1949, 2083, 2221, 2371, 2549, 2719, 2903, 3089, 3307],
    N = 16,
    M = 8192,
    lines = base.map(() => new Float32Array(M)),
    D = base.map((d) => Math.min(M - 40, d * size)),
    g = D.map((d) => 10 ** ((-3 * d) / SR / t60)),
    lp = new Float64Array(N),
    hpS = new Float64Array(N),
    dk = 1 - Math.exp((-TAU * damp) / SR),
    hk = 1 - Math.exp((-TAU * low * 0.35) / SR),
    pd = Math.round(pre * SR),
    v = new Float64Array(N),
    fL = new SVF(low, 0.6),
    fR = new SVF(low, 0.6),
    ph = D.map((_, i) => i * 0.39),
    sg = D.map((_, i) => ((i * 7) % 5 < 2 ? -1 : 1)),
    // input diffusion: four short all-passes a side
    ap = [142, 107, 379, 277].map((d) => [new Float32Array(d), new Float32Array(d + 23), 0, 0]);
  const diff = (x, side) => {
    for (const a of ap) {
      const b = a[side],
        i = a[2 + side],
        y = b[i] - 0.62 * x;
      b[i] = x + 0.62 * y;
      a[2 + side] = i + 1 === b.length ? 0 : i + 1;
      x = y;
    }
    return x;
  };
  const wob = new Float64Array(N);
  for (let i = 0; i < n; i++) {
    const xl = diff(fL.hp(i >= pd ? inL[i - pd] : 0), 0),
      xr = diff(fR.hp(i >= pd ? inR[i - pd] : 0), 1);
    if ((i & 31) === 0) for (let k = 0; k < N; k++) wob[k] = 9 * mod * (1 + Math.sin(ph[k] + (TAU * (0.21 + k * 0.043) * i) / SR));
    let sum = 0;
    for (let k = 0; k < N; k++) {
      const p = i - D[k] - wob[k] + M * 4096,
        j = Math.floor(p),
        u = p - j,
        b = lines[k];
      let y = b[j & (M - 1)] * (1 - u) + b[(j + 1) & (M - 1)] * u;
      lp[k] += (y - lp[k]) * dk;
      hpS[k] += (lp[k] - hpS[k]) * hk;
      y = (lp[k] - hpS[k] * 0.5) * g[k];
      v[k] = y;
      sum += y;
    }
    sum *= 2 / N;
    let l = 0,
      r = 0;
    for (let k = 0; k < N; k++) {
      const y = v[k];
      lines[k][i & (M - 1)] = y - sum + (k & 1 ? xr : xl) * 0.35;
      if (k & 1) r += y * sg[k];
      else l += y * sg[k];
    }
    out[0][i] = l * 0.8 + r * 0.12;
    out[1][i] = r * 0.8 + l * 0.12;
  }
  return out;
}

/** Fold everything after `len` back onto the start, so echoes from the last bar ring into the first. */
export function fold(st, len) {
  return st.map((b) => {
    const o = b.slice(0, len);
    for (let i = len; i < b.length; i++) o[i % len] += b[i];
    return o;
  });
}

/** Loudness in LUFS (BS.1770 weighting, gated). */
export function lufs(st) {
  const H = 0.1 * SR,
    blocks = [],
    chans = st.map((b) => {
      const hp = new SVF(38, 0.5),
        sh = new SVF(1680, 0.7),
        e = [];
      let s = 0;
      for (let i = 0; i < b.length; i++) {
        const x = hp.hp(b[i]),
          y = x + 0.585 * sh.hp(x);
        s += y * y;
        if ((i + 1) % H === 0) {
          e.push(s / H);
          s = 0;
        }
      }
      if (e.length < 1) e.push(s / Math.max(1, b.length % H));
      return e;
    });
  const n = chans[0].length;
  for (let i = 0; i < Math.max(1, n - 3); i++) {
    let s = 0,
      m = 0;
    for (let j = i; j < Math.min(n, i + 4); j++, m++) for (const c of chans) s += c[j];
    blocks.push(s / m);
  }
  const L = (e) => -0.691 + 10 * Math.log10(e + 1e-12),
    mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length),
    a = blocks.filter((e) => L(e) > -70),
    gate = L(mean(a)) - 10;
  return L(mean(a.filter((e) => L(e) > gate)));
}

/** Look-ahead limiter. `loop` runs the signal round once first, so gain at the seam matches. */
export function limit(st, ceil = 0.89, loop = false, rel = 0.12) {
  const n = st[0].length,
    A = Math.round(0.004 * SR),
    need = new Float32Array(n);
  for (let i = 0; i < n; i++) need[i] = Math.min(1, ceil / (Math.max(...st.map((b) => Math.abs(b[i]))) + 1e-9));
  const g = new Float32Array(n),
    k = 1 - Math.exp(-1 / (rel * SR)),
    q = [];
  let s = 1,
    head = 0;
  const at = (i) => (i < n ? need[i] : loop ? need[i - n] : 1);
  for (let pass = loop ? 0 : 1; pass < 2; pass++) {
    q.length = head = 0;
    for (let j = 0; j < A; j++) {
      while (q.length > head && at(q[q.length - 1]) >= at(j)) q.pop();
      q.push(j);
    }
    for (let i = 0; i < n; i++) {
      const j = i + A;
      while (q.length > head && at(q[q.length - 1]) >= at(j)) q.pop();
      q.push(j);
      while (q[head] < i) head++;
      const m = at(q[head]);
      s = m < s ? s + (m - s) * 0.03 : s + (m - s) * k;
      g[i] = Math.min(s, need[i]);
    }
  }
  st.forEach((b) => {
    for (let i = 0; i < n; i++) b[i] *= g[i];
  });
  return st;
}
export const gain = (st, g) => {
  st.forEach((b) => {
    for (let i = 0; i < b.length; i++) b[i] *= g;
  });
  return st;
};

/** 16-bit WAV with a touch of dither. */
export function wav(st) {
  const ch = st.length,
    n = st[0].length,
    b = Buffer.alloc(44 + n * ch * 2),
    r = rng('dither');
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + n * ch * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(ch, 22);
  b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * ch * 2, 28);
  b.writeUInt16LE(ch * 2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(n * ch * 2, 40);
  for (let i = 0, o = 44; i < n; i++)
    for (let c = 0; c < ch; c++, o += 2) b.writeInt16LE(clamp(Math.round(st[c][i] * 32767 + r() - r()), -32768, 32767), o);
  return b;
}
