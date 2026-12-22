/** Turns notes into stems: a clock, tracks with their own tone, and one shared room per stem. */
import * as D from './dsp.mjs';
import { SR, hz, midi, mix2, rng, stereo } from './dsp.mjs';

const TAIL = 7;
const Q = {
  '': [0, 4, 7],
  m: [0, 3, 7],
  5: [0, 7],
  7: [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  sus4: [0, 5, 7],
  sus2: [0, 2, 7],
  dim: [0, 3, 6],
  add9: [0, 4, 7, 14],
  m9: [0, 3, 7, 14],
};
export function chord(s) {
  const m = /^([A-G][#b]?)([a-z0-9]*)(?:\/([A-G][#b]?))?$/.exec(s);
  if (!m || !Q[m[2]]) throw Error('chord ' + s);
  const root = midi(m[1] + '0') % 12;
  return { root, bass: m[3] ? midi(m[3] + '0') % 12 : root, pcs: Q[m[2]].map((i) => (root + i) % 12), q: m[2] };
}
export const chords = (s) =>
  s
    .split(/[\s|]+/)
    .filter(Boolean)
    .map(chord);
/** Lowest note of a pitch class at or above `lo`. */
export const above = (pc, lo) => lo + ((((pc - lo) % 12) + 12) % 12);
/** Chord spread over `n` voices near `mid`, moving as little as possible from the last one. */
export function voice(c, mid, n, prev) {
  let best = null,
    bc = 1e9;
  for (let lo = mid - 14; lo <= mid + 2; lo++) {
    if (!c.pcs.includes(((lo % 12) + 12) % 12)) continue;
    const v = [lo];
    while (v.length < n) {
      let x = v[v.length - 1] + 1;
      while (!c.pcs.includes(x % 12)) x++;
      v.push(x);
    }
    const mean = v.reduce((a, b) => a + b) / n,
      cost = Math.abs(mean - mid) * 0.6 + (prev ? v.reduce((a, x, i) => a + Math.abs(x - prev[i]), 0) : 0);
    if (cost < bc) {
      bc = cost;
      best = v;
    }
  }
  return best;
}
/** "D5*1.5 E5*.5 | -*2": notes with a length in beats, bars checked. */
export function tune(s, beats) {
  const out = [];
  let at = 0;
  s.split('|')
    .map((b) => b.trim())
    .filter(Boolean)
    .forEach((bar, i) => {
      let sum = 0;
      for (const w of bar.split(/\s+/)) {
        const [n, l = '1'] = w.split('*');
        if (n !== '-') out.push({ m: midi(n), at: at + sum, d: +l });
        sum += +l;
      }
      if (Math.abs(sum - beats) > 1e-6) throw Error(`bar ${i + 1} has ${sum} beats: ${bar}`);
      at += beats;
    });
  return out;
}

export class Song {
  constructor(id, { bpm, beats = 4, bars, half = bars / 2, swing = 0, room = {} }) {
    Object.assign(this, { id, beats, bars, half, swing, room });
    // Loop lengths are whole samples at both 44.1 and 48 kHz, so every stem stays in step for hours.
    const u = 147,
      n = Math.round((half * beats * 60 * SR) / bpm / u) * u;
    this.spb = n / (half * beats);
    this.stems = {};
    this.r = rng(id);
    this.cache = new Map();
  }
  stem(name, bars = this.bars, lufs = -19) {
    const len = Math.round(bars * this.beats * this.spb);
    return (this.stems[name] = { name, bars, len, lufs, dry: stereo(len + TAIL * SR), wet: stereo(len + TAIL * SR), tracks: [] });
  }
  track(st, inst, o = {}) {
    const S = this,
      { lv = -24, pan = 0, send = 0.25, hp = 0, lp = 0, loose = 0.006, eq = [], opt = {}, dly = 0 } = o,
      buf = stereo(st.dry[0].length),
      T = {
        /** m: MIDI or name, at and d in beats. */
        note(m, at, d, v = 0.7, extra = {}) {
          m = midi(m);
          const b = Math.floor(at + 1e-6),
            f = at - b,
            sw = S.swing && Math.abs(f - 0.5) < 0.01 ? S.swing : 0,
            sec = (d * S.spb) / SR,
            key = [
              inst.name,
              m,
              sec.toFixed(2),
              Math.round(v * 8),
              JSON.stringify(opt),
              JSON.stringify(extra),
              Math.floor(S.r() * 3),
            ].join();
          let x = S.cache.get(key);
          if (!x) {
            x = inst(hz(m), sec, v, S.r, { ...opt, ...extra });
            S.cache.set(key, x);
          }
          mix2(buf, x, Math.max(0, (at + sw) * S.spb + S.r.gauss() * loose * SR), 1, pan);
        },
        hit(at, v = 0.8, ...a) {
          mix2(buf, inst(v * S.r.in(0.92, 1), S.r, ...a), Math.max(0, at * S.spb + S.r.gauss() * loose * 0.5 * SR), 1, pan);
        },
        /** Sixteen-step (or 12 in three) pattern per bar: X loud, x normal, o soft, g ghost. */
        beat(pat, from, to, v = 0.8, ...a) {
          const bars = Array.isArray(pat) ? pat : [pat],
            w = { X: 1, x: 0.78, o: 0.52, g: 0.3 };
          for (let b = from; b < to; b++) {
            const p = bars[(b - from) % bars.length];
            for (let i = 0; i < p.length; i++) if (w[p[i]]) T.hit((b + i / p.length) * S.beats, v * w[p[i]], ...a);
          }
        },
        line(notes, { v = 0.7, up = 0, from = 0, legato = 0.98, slur = false, shape = true } = {}) {
          let last = null;
          for (const n of notes) {
            const peak = shape ? 0.88 + 0.12 * Math.sin((((n.at / S.beats) % 4) / 4) * Math.PI) + (n.at % S.beats === 0 ? 0.05 : 0) : 1,
              join = slur && last && Math.abs(last.at + last.d - n.at) < 0.01 && Math.abs(last.m - n.m) < 8;
            T.note(n.m + up, from + n.at, n.d * legato, Math.min(1, v * peak), join ? { from: hz(last.m + up) } : {});
            last = n;
          }
        },
        end() {
          for (const b of buf) {
            if (hp) D.filt(b, 'hp', hp);
            if (lp) D.filt(b, 'lp', lp);
            for (const [f, q, db] of eq) D.eq(b, f, q, db);
          }
          // `lv` is how loud this player sits in the mix, so no instrument drowns another by accident.
          const own = D.lufs(buf),
            g = own < -90 ? 0 : 10 ** ((lv - own) / 20);
          if (dly) {
            const d = Math.round(dly * S.spb);
            for (let k = 0; k < 2; k++) for (let i = d; i < buf[k].length; i++) buf[k][i] += buf[1 - k][i - d] * 0.3;
          }
          for (let k = 0; k < 2; k++) {
            D.mix(st.dry[k], buf[k], 0, g);
            D.mix(st.wet[k], buf[k], 0, g * send);
          }
        },
      };
    st.tracks.push(T);
    return T;
  }
  render() {
    const out = {};
    for (const st of Object.values(this.stems)) {
      st.tracks.forEach((t) => t.end());
      const wet = D.reverb(st.wet, { t60: 2.6, damp: 5200, ...this.room }),
        sum = st.dry.map((b, k) => D.mix(b, wet[k], 0, 1));
      // Tone before folding: a filter that started cold at the seam would click on every lap.
      for (const b of sum) {
        D.filt(b, 'hp', 36, 0.7);
        D.eq(b, 300, 0.8, -1.2);
        D.eq(b, 3600, 0.7, 1.5);
        D.eq(b, 10000, 0.5, 4);
      }
      const f = D.fold(sum, st.len);
      D.gain(f, 10 ** ((st.lufs - D.lufs(f)) / 20));
      D.limit(f, 0.7, true);
      out[st.name] = f;
    }
    return out;
  }
}
