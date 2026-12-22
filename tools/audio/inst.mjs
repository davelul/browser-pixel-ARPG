/** Instruments. Each takes (hz, seconds, velocity 0..1, random, options) and returns mono or stereo samples. */
import { SR, TAU, SVF, clamp, eq, filt, look, secs, stereo, table } from './dsp.mjs';

const swell = (t, dur, a, r) => (t < a ? Math.sin((t / a) * 1.5708) ** 2 : t < dur ? 1 : Math.exp((-(t - dur) / r) * 4));

/** A section of bowed players: each one slightly out of tune, with a vibrato of their own. */
export function strings(f, dur, vel, r, o = {}) {
  const { voices = 7, att = 0.35, rel = 0.5, bright = 1, vib = 1, wide = 0.85, wave = 'saw' } = o,
    n = secs(dur + rel * 1.4),
    out = stereo(n),
    T = table(wave, f);
  for (let v = 0; v < voices; v++) {
    const cents = r.gauss() * 9,
      vr = r.in(4.8, 6.1),
      vd = r.in(5, 12) * vib,
      p0 = r() * TAU,
      late = r() * att * 0.35,
      pan = voices > 1 ? ((v / (voices - 1)) * 2 - 1) * wide : 0,
      gl = Math.cos(((pan + 1) * Math.PI) / 4),
      gr = Math.sin(((pan + 1) * Math.PI) / 4),
      dr = r.in(0.3, 0.9);
    let ph = r(),
      inc = f / SR;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      if ((i & 31) === 0)
        inc =
          (f / SR) * 2 ** ((cents + vd * Math.min(1, t / 0.6) * Math.sin(p0 + TAU * vr * t) + 4 * Math.sin(p0 * 3 + TAU * dr * t)) / 1200);
      ph += inc;
      if (ph >= 1) ph -= 1;
      const e = swell(t - late, dur - late, att, rel);
      if (t < late) continue;
      const y = look(T, ph) * e;
      out[0][i] += y * gl;
      out[1][i] += y * gr;
    }
  }
  const cut = clamp((900 + 3600 * vel) * bright, 300, 12000);
  for (const b of out) {
    const l1 = new SVF(cut, 0.6),
      h = new SVF(Math.min(f * 0.8, 160), 0.7);
    for (let i = 0; i < n; i++) b[i] = h.hp(l1.lp(b[i]));
    eq(b, 420, 1.2, 2.5);
    eq(b, 1150, 1.5, -3);
    eq(b, 2700, 1.2, 3);
    for (let i = 0; i < n; i++) b[i] *= (0.42 / Math.sqrt(voices)) * (0.35 + 0.65 * vel);
  }
  return out;
}
/** Short bow strokes for driving figures. */
export function spicc(f, dur, vel, r, o = {}) {
  const s = strings(f, Math.min(dur, 0.09), vel, r, { att: 0.012, rel: 0.2, vib: 0, voices: 6, bright: 1.15, ...o }),
    q = new SVF(Math.min(5000, f * 6), 1.2);
  for (const b of s) for (let i = 0; i < 900 && i < b.length; i++) b[i] += q.bp(r() * 2 - 1) * 0.12 * vel * Math.exp(-i / 260);
  return s;
}
/** Keyed fiddle: one bowed string over a set of open ones that ring along. `from` slides in from the last note. */
export function fiddle(f, dur, vel, r, { from = 0, soft = 0.07 } = {}) {
  const rel = 0.22,
    n = secs(dur + rel * 1.5),
    b = new Float32Array(n),
    T = table('saw', f),
    T2 = table('pulse', f),
    noise = new SVF(3200, 0.8),
    vr = r.in(5.2, 5.9),
    sl = from ? Math.log2(from / f) * 1200 : -35;
  let ph = r(),
    p2 = r(),
    inc = f / SR,
    fl = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if ((i & 31) === 0) {
      fl += (r.gauss() - fl) * 0.06;
      inc = (f / SR) * 2 ** ((sl * Math.exp(-t / 0.028) + 13 * clamp((t - 0.22) / 0.4, 0, 1) * Math.sin(TAU * vr * t) + fl * 8) / 1200);
    }
    ph += inc;
    p2 += inc * 1.0022;
    if (ph >= 1) ph--;
    if (p2 >= 1) p2--;
    const e = swell(t, dur, soft, rel) * (1 - 0.18 * Math.exp(-t / 0.12) + 0.07 * fl);
    b[i] = (look(T, ph) * 0.75 + look(T2, p2) * 0.45 + noise.bp(r() * 2 - 1) * (0.05 + 0.25 * Math.exp(-t / 0.03))) * e;
  }
  const cut = 2200 + 3800 * vel;
  filt(b, 'lp', cut, 0.6);
  filt(b, 'hp', Math.min(190, f * 0.8), 0.7);
  for (const [q, w, g] of [
    [285, 4, 5],
    [460, 5, 6],
    [720, 4, 3],
    [1300, 2, -5],
    [2500, 2, 4],
  ])
    eq(b, q, w, g);
  for (let i = 0; i < n; i++) b[i] *= 0.24 * (0.4 + 0.6 * vel);
  return b;
}
export function flute(f, dur, vel, r, { breath = 1, wood = 0, from = 0 } = {}) {
  const rel = 0.12,
    n = secs(dur + rel * 1.6),
    b = new Float32Array(n),
    h = wood ? [1, 0.12, 0.34, 0.05, 0.1, 0.02] : [1, 0.42 * (0.5 + vel * 0.5), 0.2 * vel, 0.07 * vel, 0.03],
    b1 = new SVF(f, 9),
    b2 = new SVF(f * 2.01, 7),
    b3 = new SVF(4200, 0.7),
    vr = r.in(4.7, 5.4),
    sl = from ? Math.log2(from / f) * 1200 : -28;
  let ph = 0,
    inc = f / SR,
    fl = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR,
      vb = clamp((t - 0.25) / 0.5, 0, 1) * Math.sin(TAU * vr * t);
    if ((i & 31) === 0) {
      fl += (r.gauss() - fl) * 0.05;
      inc = (f / SR) * 2 ** ((sl * Math.exp(-t / 0.022) + vb * 9 + fl * 7) / 1200);
    }
    ph += inc;
    let y = 0;
    for (let k = 0; k < h.length; k++) if (f * (k + 1) < 16000) y += h[k] * Math.sin(TAU * ph * (k + 1)) * (k ? 1 + vb * 0.35 : 1);
    const w = r() * 2 - 1,
      air = b1.bp(w) * 1.1 + b2.bp(w) * 0.6 + b3.bp(w) * 0.1;
    b[i] = (y * (1 + 0.12 * vb + 0.06 * fl) + air * breath * (0.35 + 1.4 * Math.exp(-t / 0.035))) * swell(t, dur, 0.045, rel);
  }
  for (let i = 0; i < n; i++) b[i] *= 0.24 * (0.4 + 0.6 * vel);
  return b;
}
/** Hollow single-reed, for the marsh. */
export function reed(f, dur, vel, r, { from = 0 } = {}) {
  const rel = 0.1,
    n = secs(dur + rel * 1.6),
    b = new Float32Array(n),
    T = table('reed', f),
    air = new SVF(1800, 0.8),
    sl = from ? Math.log2(from / f) * 1200 : -20;
  let ph = 0,
    inc = f / SR;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if ((i & 31) === 0)
      inc = (f / SR) * 2 ** ((sl * Math.exp(-t / 0.03) + 7 * clamp((t - 0.3) / 0.4, 0, 1) * Math.sin(TAU * 5 * t)) / 1200);
    ph += inc;
    if (ph >= 1) ph--;
    b[i] = (look(T, ph) + air.bp(r() * 2 - 1) * 0.05) * swell(t, dur, 0.04, rel);
  }
  filt(b, 'lp', 1100 + 2200 * vel, 0.8);
  for (let i = 0; i < n; i++) b[i] *= 0.3 * (0.4 + 0.6 * vel);
  return b;
}
/** A plucked string: a burst of noise circling in a delay line that loses treble each lap. */
export function pluck(f, dur, vel, r, o = {}) {
  const { t60 = 3.2, dull = 0.35, pick = 0.16, body = 1, mute = 0, ring = 2.5 } = o,
    n = secs(Math.min(dur + 0.4 + (mute ? 0 : ring), 6)),
    b = new Float32Array(n),
    P = SR / f - dull,
    M = Math.ceil(P) + 4,
    d = new Float32Array(M),
    g = 10 ** (-3 / (f * (mute || t60 * (220 / f) ** 0.35))),
    ex = new SVF(1200 + 7500 * vel * vel, 0.6),
    len = Math.floor(P),
    raw = new Float32Array(len);
  let mean = 0;
  for (let i = 0; i < len; i++) mean += raw[i] = ex.lp(r() * 2 - 1);
  mean /= len;
  const pk = Math.max(1, Math.round(P * pick));
  for (let i = 0; i < len; i++) d[i] = raw[i] - mean - (i >= pk ? raw[i - pk] - mean : 0) * 0.9;
  const I = Math.floor(P),
    u = P - I;
  let w = len,
    z = 0;
  const stop = secs(dur);
  for (let i = 0; i < n; i++) {
    const a = d[(w - I + M * 2) % M],
      c = d[(w - I - 1 + M * 2) % M];
    let y = a * (1 - u) + c * u;
    const l = y * (1 - dull) + z * dull;
    z = y;
    y = l * (i > stop && !mute ? g * (1 - 0.9 / (f * ring * 0.35 + 1)) : g);
    d[w % M] = y;
    w = (w + 1) % M;
    b[i] = y;
  }
  if (body) {
    eq(b, 110, 2, 3 * body);
    eq(b, 220, 3, 3 * body);
    eq(b, 2400, 1, 2 * body);
  }
  let pkv = 1e-6;
  for (let i = 0; i < 4000 && i < n; i++) pkv = Math.max(pkv, Math.abs(b[i]));
  const k = (0.5 * (0.3 + 0.7 * vel)) / pkv,
    fo = secs(0.05);
  for (let i = 0; i < n; i++) b[i] *= k * Math.min(1, (n - i) / fo, (i + 1) / 24);
  return b;
}
/** Struck bars and bells: a sum of decaying sines. partials: [ratio, level, seconds]. */
export function modal(f, partials, vel, r, { click = 0.2, clickF = 3500, len = 0, detune = 0 } = {}) {
  const n = secs(len || Math.max(...partials.map((p) => p[2])) * 1.15),
    b = new Float32Array(n);
  for (const [q, a, t] of partials) {
    const w = f * q * (1 + detune * r.gauss() * 0.002);
    if (w > 17000) continue;
    const amp = a * (q > 2 ? 0.35 + 0.65 * vel : 1),
      dk = Math.exp(-6.9 / (t * SR)),
      c = 2 * Math.cos((TAU * w) / SR);
    let y1 = Math.sin(-(TAU * w) / SR),
      y2 = Math.sin((-2 * TAU * w) / SR),
      e = amp;
    const m = Math.min(n, secs(t * 1.4));
    for (let i = 0; i < m; i++) {
      const y = c * y1 - y2;
      y2 = y1;
      y1 = y;
      b[i] += y * e;
      e *= dk;
    }
  }
  if (click) {
    const q = new SVF(clickF, 0.8);
    for (let i = 0; i < 1400 && i < n; i++) b[i] += q.bp(r() * 2 - 1) * click * vel * Math.exp(-i / 130);
  }
  const fo = secs(0.03);
  for (let i = 0; i < n; i++) b[i] *= 0.4 * (0.25 + 0.75 * vel) * Math.min(1, (n - i) / fo, (i + 1) / 12);
  return b;
}
export const marimba = (f, d, v, r) =>
  modal(
    f,
    [
      [1, 1, 0.9 * (260 / f) ** 0.4],
      [3.93, 0.3, 0.22],
      [9.4, 0.12, 0.07],
    ],
    v,
    r,
    { click: 0.35, clickF: 1400 },
  );
export const celesta = (f, d, v, r) =>
  modal(
    f,
    [
      [1, 1, 2.1],
      [2.0, 0.16, 1.2],
      [4.02, 0.22, 0.6],
      [8.1, 0.05, 0.2],
    ],
    v,
    r,
    { click: 0.12 },
  );
export const musicbox = (f, d, v, r) =>
  modal(
    f,
    [
      [1, 1, 1.8],
      [2.002, 0.3, 1],
      [5.42, 0.26, 0.35],
      [10.2, 0.08, 0.12],
    ],
    v,
    r,
    { click: 0.25, clickF: 5200, detune: 1 },
  );
export const glock = (f, d, v, r) =>
  modal(
    f,
    [
      [1, 1, 1.9],
      [2.76, 0.35, 0.8],
      [5.4, 0.2, 0.3],
      [8.93, 0.07, 0.12],
    ],
    v,
    r,
    { click: 0.2, clickF: 6500 },
  );
/** A cast church bell, minor third and all. */
export const tower = (f, d, v, r) =>
  modal(
    f,
    [
      [0.5, 0.75, 8],
      [1, 0.9, 6],
      [1.003, 0.4, 6.4],
      [1.19, 0.65, 4.4],
      [1.5, 0.3, 3],
      [2, 0.75, 3.2],
      [2.006, 0.3, 3],
      [2.52, 0.24, 1.8],
      [3.01, 0.26, 1.5],
      [4.17, 0.2, 1],
      [5.43, 0.14, 0.7],
      [6.8, 0.09, 0.4],
    ],
    v,
    r,
    { click: 0.6, clickF: 2100, len: 8 },
  );
export const anvil = (f, d, v, r) =>
  modal(
    f,
    [
      [1, 0.7, 0.7],
      [1.51, 0.5, 0.5],
      [2.67, 0.7, 0.8],
      [3.94, 0.5, 0.45],
      [5.62, 0.45, 0.5],
      [7.31, 0.3, 0.25],
    ],
    v,
    r,
    { click: 1.1, clickF: 4800, detune: 2 },
  );

/** Hammered dulcimer: two strings a course, slightly apart. */
export function dulcimer(f, d, v, r) {
  const a = pluck(f * 1.0009, d, v, r, { t60: 2.4, dull: 0.16, pick: 0.09, body: 0.6, ring: 1.6 }),
    b = pluck(f * 0.9989, d, v, r, { t60: 2.4, dull: 0.18, pick: 0.11, body: 0.6, ring: 1.6 });
  return [a.map((x, i) => x * 0.65 + b[i] * 0.4), b.map((x, i) => x * 0.65 + a[i] * 0.4)];
}

const VOWEL = {
  ah: [
    [730, 1, 7],
    [1130, 0.55, 9],
    [2750, 0.22, 11],
    [3500, 0.13, 12],
  ],
  oh: [
    [480, 1, 7],
    [830, 0.5, 9],
    [2600, 0.1, 11],
    [3300, 0.06, 12],
  ],
  oo: [
    [330, 1, 6],
    [700, 0.22, 8],
    [2500, 0.05, 11],
    [3300, 0.03, 12],
  ],
  mm: [
    [260, 1, 5],
    [900, 0.06, 8],
    [2300, 0.03, 10],
    [3000, 0.02, 10],
  ],
};
export function choir(f, dur, vel, r, o = {}) {
  const { vowel = 'ah', att = 0.5, rel = 0.8, voices = 8, wide = 0.9 } = o,
    n = secs(dur + rel * 1.4),
    src = stereo(n),
    T = table('glottal', f);
  for (let v = 0; v < voices; v++) {
    const cents = r.gauss() * 13,
      vr = r.in(4.6, 6),
      vd = r.in(10, 24),
      p0 = r() * TAU,
      late = r() * att * 0.4,
      pan = ((v / (voices - 1)) * 2 - 1) * wide,
      gl = Math.cos(((pan + 1) * Math.PI) / 4),
      gr = Math.sin(((pan + 1) * Math.PI) / 4);
    let ph = r(),
      inc = f / SR;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      if ((i & 31) === 0)
        inc =
          (f / SR) *
          2 **
            ((cents +
              vd * clamp((t - 0.3) / 0.6, 0, 1) * Math.sin(p0 + TAU * vr * t) -
              45 * Math.exp(-t / 0.09) +
              6 * Math.sin(p0 + t * 1.7)) /
              1200);
      ph += inc;
      if (ph >= 1) ph--;
      if (t < late) continue;
      const y = look(T, ph) * swell(t - late, dur - late, att, rel);
      src[0][i] += y * gl;
      src[1][i] += y * gr;
    }
  }
  const F = VOWEL[vowel];
  return src.map((s) => {
    const bank = F.map(([q, , w]) => new SVF(q * (f > 300 ? 1.12 : 1), w * 0.55)),
      low = new SVF(f * 1.4, 0.7),
      air = new SVF(3400, 0.8),
      b = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let y = low.lp(s[i]) * 0.32;
      for (let k = 0; k < F.length; k++) y += bank[k].bp(s[i]) * F[k][1];
      b[i] =
        (y + air.bp(r() * 2 - 1) * 0.016 * swell(i / SR, dur, att, rel) * voices ** 0.5) * (0.85 / Math.sqrt(voices)) * (0.35 + 0.65 * vel);
    }
    return b;
  });
}
/** Horns and low brass. The tone opens with the breath, so loud notes bite and soft ones glow. */
export function brass(f, dur, vel, r, o = {}) {
  const { voices = 4, att = 0.07, rel = 0.22, open = 1 } = o,
    n = secs(dur + rel * 1.4),
    out = stereo(n),
    T = table('saw', f);
  for (let v = 0; v < voices; v++) {
    const c = r.gauss() * 7,
      pan = voices > 1 ? ((v / (voices - 1)) * 2 - 1) * 0.55 : 0,
      gl = Math.cos(((pan + 1) * Math.PI) / 4),
      gr = Math.sin(((pan + 1) * Math.PI) / 4),
      late = r() * 0.02,
      lp = new SVF(500, 0.9),
      lp2 = new SVF(500, 0.6),
      p0 = r() * 6;
    let ph = r(),
      inc = f / SR;
    for (let i = 0; i < n; i++) {
      const t = i / SR - late;
      if (t < 0) continue;
      const e = swell(t, dur, att, rel) * (1 + 0.25 * Math.exp(-((t - att) ** 2) / 0.004));
      if ((i & 31) === 0) {
        inc = (f / SR) * 2 ** ((c - 55 * Math.exp(-t / 0.03) + 5 * Math.min(1, t) * Math.sin(p0 + TAU * 4.8 * t)) / 1200);
        const q = clamp(f * 1.2 + e * (250 + f * 6 * vel * open), 120, 9000);
        lp.set(q, 0.9);
        lp2.set(q * 1.5, 0.6);
      }
      ph += inc;
      if (ph >= 1) ph--;
      const y = Math.tanh(lp2.lp(lp.lp(look(T, ph) * e)) * (1 + vel)) / (1 + vel * 0.6);
      out[0][i] += y * gl;
      out[1][i] += y * gr;
    }
  }
  for (const b of out) {
    eq(b, 550, 1.5, 2.5);
    for (let i = 0; i < n; i++) b[i] *= (0.6 / Math.sqrt(voices)) * (0.3 + 0.7 * vel);
  }
  return out;
}
/** Soft moving synth bed under the acoustic players. */
export function glass(f, dur, vel, r, { att = 1.2, rel = 1.6, dark = 0 } = {}) {
  const n = secs(dur + rel * 1.4),
    out = stereo(n),
    set = [1, 1, 2, 3, 4.01, 6.02];
  set.forEach((k, j) => {
    const w = f * k * 2 ** (r.gauss() / 200);
    if (w > 14000) return;
    const a = (1 / k ** (1.1 + dark * 0.5)) * (j < 2 ? 0.7 : 0.5),
      tr = r.in(0.08, 0.4),
      p = r() * TAU,
      pn = j % 2 ? 0.75 : -0.75;
    for (let i = 0; i < n; i++) {
      const t = i / SR,
        y = Math.sin(TAU * w * t + p) * a * swell(t, dur, att, rel) * (0.6 + 0.4 * Math.sin(p * 2 + TAU * tr * t));
      out[0][i] += y * (1 - pn) * 0.5;
      out[1][i] += y * (1 + pn) * 0.5;
    }
  });
  for (const b of out) for (let i = 0; i < n; i++) b[i] *= 0.2 * (0.3 + 0.7 * vel);
  return out;
}
export function sub(f, dur, vel, r, { att = 0.02, rel = 0.15, grit = 0.4 } = {}) {
  const n = secs(dur + rel * 1.4),
    b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR,
      s = Math.sin(TAU * f * t);
    b[i] =
      (s + grit * Math.tanh(3 * s) * 0.4 + grit * 0.25 * Math.sin(TAU * 2 * f * t)) * swell(t, dur, att, rel) * 0.4 * (0.3 + 0.7 * vel);
  }
  return b;
}

// ---------------------------------------------------------------- drums
/** A skin: stretched when struck, so the pitch falls as it settles. */
export function skin(f, vel, r, { len = 1.1, drop = 0.35, slap = 0.5, slapF = 1800, tight = 1 } = {}) {
  const n = secs(len),
    b = new Float32Array(n),
    M = [
      [1, 1, 1],
      [1.594, 0.5, 0.55],
      [2.136, 0.32, 0.4],
      [2.296, 0.22, 0.36],
      [2.653, 0.17, 0.3],
      [3.16, 0.12, 0.22],
      [3.6, 0.09, 0.18],
    ],
    ph = M.map(() => 0),
    q = new SVF(slapF, 0.7),
    q2 = new SVF(320, 0.7),
    jit = M.map(() => 1 + r.gauss() * 0.012);
  for (let i = 0; i < n; i++) {
    const t = i / SR,
      bend = 1 + drop * vel * Math.exp(-t / 0.032);
    let y = 0;
    for (let k = 0; k < M.length; k++) {
      ph[k] += (f * M[k][0] * jit[k] * bend) / SR;
      y += M[k][1] * (k ? 0.45 + 0.55 * vel : 1) * Math.sin(TAU * ph[k]) * Math.exp((-t * 5 * tight) / (len * M[k][2]));
    }
    const w = r() * 2 - 1;
    y += q.bp(w) * slap * vel * Math.exp(-t / 0.012) * 1.6 + q2.lp(w) * 0.5 * vel * Math.exp(-t / 0.045);
    b[i] = Math.tanh(y * 0.9) * 0.62 * (0.2 + 0.8 * vel) * Math.min(1, (n - i) / 900, (i + 1) / 20);
  }
  return b;
}
export const taiko = (v, r) => skin(r.in(66, 69), v, r, { len: 1.5, slap: 0.55, slapF: 1300 });
export const odaiko = (v, r) => skin(r.in(43, 45), v, r, { len: 2.4, slap: 0.4, slapF: 800, drop: 0.45 });
export const tom = (v, r, f = 118) => skin(f * r.in(0.985, 1.015), v, r, { len: 0.8, slap: 0.6 });
export const frame = (v, r) => skin(r.in(92, 96), v, r, { len: 0.7, slap: 0.35, slapF: 2600, drop: 0.2 });
export const tek = (v, r) => skin(r.in(330, 350), v, r, { len: 0.16, slap: 1, slapF: 3400, drop: 0.1 });
export function burst(v, r, { f = 7000, q = 0.7, att = 0.004, dec = 0.05, type = 'bp', len = 0 } = {}) {
  const n = secs(len || att + dec * 6),
    b = new Float32Array(n),
    s = new SVF(f, q);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    b[i] = s[type](r() * 2 - 1) * v * (t < att ? t / att : Math.exp(-(t - att) / dec)) * Math.min(1, (n - i) / 200);
  }
  return b;
}
export const shaker = (v, r) => burst(v * 0.5, r, { f: r.in(6400, 7600), q: 1, att: 0.018, dec: 0.022 });
export const wood = (v, r, f = 900) =>
  modal(
    f,
    [
      [1, 1, 0.09],
      [2.6, 0.5, 0.05],
      [4.9, 0.2, 0.03],
    ],
    v,
    r,
    { click: 0.6, clickF: 2600 },
  );
export function snare(v, r) {
  const b = skin(r.in(176, 184), v, r, { len: 0.4, slap: 0.8, slapF: 2600, drop: 0.15 }),
    s = burst(v, r, { f: 4300, q: 0.5, att: 0.002, dec: 0.075, len: 0.4 });
  return b.map((x, i) => x * 0.6 + s[i] * 0.45);
}
export function jingle(v, r) {
  const n = secs(0.35),
    b = new Float32Array(n);
  for (let k = 0; k < 7; k++) {
    const m = modal(
        r.in(4200, 9500),
        [
          [1, 1, 0.16],
          [1.37, 0.6, 0.1],
        ],
        v,
        r,
        { click: 0 },
      ),
      at = secs(r() * 0.03);
    for (let i = 0; i < m.length && at + i < n; i++) b[at + i] += m[i] * 0.2;
  }
  return b;
}
/** Cymbal; `swell` seconds of rise before the crash. */
export function cymbal(v, r, { rise = 0, dec = 1.6 } = {}) {
  const n = secs(rise + dec * 2.4),
    out = stereo(n);
  for (const b of out) {
    const fs = Array.from({ length: 22 }, () => r.in(420, 9000) ** 1),
      ph = fs.map(() => r()),
      h = new SVF(2400, 0.6),
      nb = new SVF(7800, 0.5);
    for (let i = 0; i < n; i++) {
      const t = i / SR,
        e = t < rise ? (t / rise) ** 2.6 : Math.exp((-(t - rise) / dec) * 3);
      let y = 0;
      for (let k = 0; k < fs.length; k++) {
        ph[k] += fs[k] / SR;
        if (ph[k] >= 1) ph[k] -= 1;
        y += ph[k] < 0.5 ? 1 : -1;
      }
      b[i] = (h.hp(y * 0.05) + nb.bp(r() * 2 - 1) * 0.55) * e * 0.3 * v * Math.min(1, (n - i) / 2000);
    }
    filt(b, 'lp', 11000, 0.6);
  }
  return out;
}
