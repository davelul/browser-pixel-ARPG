/** The seven pieces. Each has a calm stem; the maps add a fight stem and a boss stem on top, in step with it. */
import * as I from './inst.mjs';
import { Song, above, chords, tune, voice } from './score.mjs';

// ---------------------------------------------------------------- shared arranging
function pad(S, t, ch, { from = 0, bars = ch.length, mid = 60, n = 4, v = 0.55, each = 1, swellTo = 0 }) {
  let prev = null;
  for (let b = 0; b < bars; b += each) {
    const c = ch[b % ch.length];
    let len = each;
    while (b + len < bars && ch[(b + len) % ch.length] === c) len++;
    prev = voice(c, mid, n, prev);
    prev.forEach((m, i) => t.note(m, (from + b) * S.beats, len * S.beats * 1.02, v + (swellTo * b) / bars - i * 0.02));
    b += len - each;
  }
}
/** Broken chords. `steps` index into the voicing, null rests; evenly spread over the bar. */
function arp(S, t, ch, { from = 0, bars = ch.length, mid = 64, n = 5, steps, v = 0.55, len = 1, skip = 0 }) {
  let prev = null;
  for (let b = 0; b < bars; b++) {
    const st = Array.isArray(steps[0]) ? steps[b % steps.length] : steps;
    prev = voice(ch[b % ch.length], mid, n, prev);
    st.forEach((s, i) => {
      if (s === null || s === undefined || S.r() < skip) return;
      t.note(prev[s], (from + b + i / st.length) * S.beats, len, v * (i === 0 ? 1.15 : i % 4 === 0 ? 1.02 : 0.85) * S.r.in(0.93, 1.05));
    });
  }
}
function bass(S, t, ch, { from = 0, bars = ch.length, lo = 33, pat, v = 0.7 }) {
  for (let b = 0; b < bars; b++) {
    const c = ch[b % ch.length],
      r = above(c.bass, lo),
      f = above(c.pcs[c.pcs.length > 2 ? 2 : 1], r),
      p = Array.isArray(pat[0][0]) ? pat[b % pat.length] : pat;
    for (const [at, d, k = 0, w = 1] of p) t.note(k === 1 ? f : k === 2 ? r + 12 : r, (from + b) * S.beats + at, d, v * w);
  }
}
/** Driving low strings and a rising fast figure above: the engine of every fight. */
function drive(S, st, ch, { lo = 38, mid = 62, low, high, v = 0.75, bright = 1.1 }) {
  const a = S.track(st, I.spicc, { lv: -19.5, pan: -0.25, send: 0.14, opt: { bright } }),
    b = S.track(st, I.spicc, { lv: -22.5, pan: 0.35, send: 0.2, hp: 180, opt: { bright: bright * 1.1 } });
  let prev = null;
  ch.forEach((c, bar) => {
    const r = above(c.bass, lo);
    [...low].forEach((k, i) => {
      if (k === '.') return;
      const m = k === '5' ? above(c.pcs[c.pcs.length > 2 ? 2 : 1], r) : k === '8' ? r + 12 : k === 'b' ? r + 1 : r;
      a.note(m, (bar + i / low.length) * S.beats, 0.25, v * (k === 'R' ? 1.2 : i % 4 === 0 ? 1 : 0.8));
      if (k === 'R') a.note(m - 12, (bar + i / low.length) * S.beats, 0.4, v);
    });
    prev = voice(c, mid + (bar % 8 > 3 ? 3 : 0), 4, prev);
    const h = Array.isArray(high) ? high[bar % high.length] : high;
    [...h].forEach((k, i) => {
      if (k !== '.') b.note(prev[+k], (bar + i / h.length) * S.beats, 0.2, v * (i % 4 === 0 ? 0.95 : 0.7));
    });
  });
}
function kit(S, st, bars, { big, small, tick, snare, clap, fill = true, extra }) {
  const o = S.track(st, I.odaiko, { lv: -22, send: 0.22, hp: 42, eq: [[95, 1, 3]] }),
    t = S.track(st, I.taiko, { lv: -20.5, pan: -0.15, send: 0.2, hp: 55, eq: [[1500, 0.8, 5]] }),
    m = S.track(st, I.tom, { lv: -23, pan: 0.3, send: 0.22 }),
    k = S.track(st, I.tek, { lv: -26, pan: 0.35, send: 0.25 }),
    s = S.track(st, I.shaker, { lv: -28, pan: -0.4, send: 0.1 }),
    n = S.track(st, I.snare, { lv: -22, pan: 0.05, send: 0.28 });
  if (big) o.beat(big, 0, bars, 0.9);
  if (small) t.beat(small, 0, bars, 0.8);
  if (tick) s.beat(tick, 0, bars, 0.8);
  if (snare) n.beat(snare, 0, bars, 0.75);
  if (clap) k.beat(clap, 0, bars, 0.8);
  if (fill)
    for (let b = 3; b < bars; b += 4) {
      const end = (b + 1) * S.beats,
        N = b % 8 === 7 ? 6 : 3;
      for (let i = 0; i < N; i++) m.hit(end - (N - i) * 0.25, 0.55 + (0.4 * i) / N, 150 - i * 12);
    }
  if (extra) extra(S, st);
}
/** Horns carry the theme over choir and heavy drums. */
function bossStem(S, ch, mel, { up = 0, v = 0.8, vowel = 'ah', drums, stab, choirMid = 64, lo = 26 }) {
  const st = S.stem('boss', S.half, -17.5),
    h = S.track(st, I.brass, { lv: -16.5, pan: -0.15, send: 0.3, opt: { voices: 5 } }),
    low = S.track(st, I.brass, { lv: -20, pan: 0.2, send: 0.22, opt: { voices: 3, open: 0.8, att: 0.04 } }),
    c = S.track(st, I.choir, { lv: -20, send: 0.45, hp: 150, opt: { vowel, voices: 10, att: 0.22 } }),
    cy = S.track(st, I.cymbal, { lv: -25, send: 0.3 });
  h.line(mel, { v, up, legato: 0.94 });
  pad(S, c, ch, { mid: choirMid, n: 4, v: 0.75 });
  ch.forEach((x, b) => {
    const r = above(x.bass, lo);
    for (const [at, d, w = 1] of stab[b % stab.length]) {
      low.note(r, b * S.beats + at, d, 0.85 * w);
      low.note(r + (x.pcs.length > 2 && x.q !== 'dim' ? 7 : 12), b * S.beats + at, d, 0.7 * w);
    }
  });
  for (let b = 0; b < S.half; b += 4) cy.hit(b * S.beats, b % 8 ? 0.55 : 0.9);
  for (let b = 7; b < S.half; b += 8) cy.hit((b + 1) * S.beats - 2, 0.6, { rise: (2 * S.spb) / 44100, dec: 0.3 });
  kit(S, st, S.half, drums);
  return st;
}

// ---------------------------------------------------------------- title: the lanterns' theme
function title() {
  const S = new Song('title', { bpm: 74, bars: 32, room: { t60: 3.6, damp: 4800 } }),
    st = S.stem('calm', 32, -18),
    A = 'Dm Dm Bb F | C C Gm A | Dm F C Gm | Bb C ',
    ch = chords(A + 'A A |' + A + 'Dm Dm'),
    one = `D5*2 A5*1.5 G5*.5 | F5 E5 D5*2 | F5*2 D5 Bb4 | C5*3 - | E5*1.5 F5*.5 G5*2 | E5 D5 C5*2 | D5*1.5 C5*.5 Bb4 D5 | C#5*3 - |
      D5*2 A5*1.5 G5*.5 | A5 C6 A5*2 | G5*1.5 F5*.5 E5*2 | Bb5 A5 G5*2 | F5*1.5 G5*.5 A5 Bb5 |`,
    m1 = tune(one + ' G5*2 E5*2 | E5*1.5 F5*.5 E5 C#5 | A4*3 -', 4),
    m2 = tune(one + ' C6*2 G5 E5 | D5*4 | -*4', 4),
    harp = S.track(st, I.pluck, { lv: -24, pan: 0.3, send: 0.45, opt: { t60: 4.5, dull: 0.42, body: 0.5 }, loose: 0.009 }),
    str = S.track(st, I.strings, { lv: -24, send: 0.4, opt: { att: 0.9, rel: 1.2, bright: 0.8 } }),
    low = S.track(st, I.strings, { lv: -26, send: 0.25, opt: { att: 0.5, rel: 0.8, bright: 0.6, voices: 5, wide: 0.3 } }),
    fid = S.track(st, I.fiddle, { lv: -19.5, pan: -0.12, send: 0.5, loose: 0.01 }),
    fl = S.track(st, I.flute, { lv: -23, pan: 0.22, send: 0.55 }),
    hi = S.track(st, I.strings, { lv: -20, pan: -0.1, send: 0.45, opt: { att: 0.18, rel: 0.5, voices: 9 } }),
    co = S.track(st, I.choir, { lv: -24, send: 0.6, hp: 140, opt: { vowel: 'oo', att: 1.1, rel: 1.4 } }),
    ca = S.track(st, I.celesta, { lv: -29, pan: 0.45, send: 0.6, dly: 0.75 }),
    dr = S.track(st, I.odaiko, { lv: -25, send: 0.5 }),
    cy = S.track(st, I.cymbal, { lv: -30, send: 0.5 }),
    hn = S.track(st, I.brass, { lv: -24, pan: 0.15, send: 0.5, opt: { att: 0.16, open: 0.55 } });
  arp(S, harp, ch, {
    mid: 62,
    n: 6,
    steps: [
      [0, 2, 3, 4, 5, 4, 3, 2],
      [1, 2, 3, 5, 4, 3, 2, 3],
    ],
    v: 0.6,
    len: 2,
  });
  pad(S, str, ch, { mid: 57, n: 4, v: 0.42, swellTo: 0.25 });
  bass(S, low, ch, { lo: 36, pat: [[0, 4]], v: 0.55 });
  fid.line(m1, { v: 0.62, up: -12, slur: true });
  hi.line(m2, { v: 0.78, from: 64 });
  hn.line(m2, { v: 0.62, up: -12, from: 64 });
  fl.line(tune('-*4|-*4|-*4|A5 C6 F6*2|-*4|G5 C6 E6*2|-*4|-*4|-*4|C6*2 F6*2|E6*3 -|-*4|D6*3 -|-*4|A5 D6 F6*2|A6*4', 4), {
    v: 0.5,
    from: 64,
  });
  pad(S, co, ch.slice(8, 16), { from: 8, mid: 62, n: 3, v: 0.5 });
  pad(S, co, ch.slice(16), { from: 16, mid: 64, n: 4, v: 0.68 });
  ca.line(tune('-*4|-*2 D6 A6|-*4|-*2 C6 F6|-*4|-*2 G5 E6|-*4|-*2 A5 E6', 4), { v: 0.5 });
  ca.line(tune('-*2 A6 D6|-*4|-*2 E6 G6|-*4|-*2 D6 F6|-*4|-*2 A5 C#6|-*4', 4), { v: 0.45, from: 32 });
  dr.beat(['x.......o.......', 'x...........o.o.'], 16, 30, 0.7);
  dr.beat('o...............', 8, 16, 0.6);
  cy.hit(62, 0.8, { rise: (2 * S.spb) / 44100, dec: 2 });
  cy.hit(94, 0.5, { rise: (2 * S.spb) / 44100, dec: 1.6 });
  return S;
}

// ---------------------------------------------------------------- town: a polska in the lamplight
function town() {
  const S = new Song('town', { bpm: 112, beats: 3, bars: 48, room: { t60: 1.7, damp: 5200 } }),
    st = S.stem('calm', 48, -20),
    cA = chords('G G C D | G Em Am D | G G C D | Em C D G'),
    cB = chords('Em Em D D | C C G D | Em Em D D | C D G G'),
    cC = chords('C G D Em | C G Am D | C G B7 Em | C D G G'),
    ch = [...cA, ...cB, ...cC],
    A = tune(
      `G4 B4 D5 | G5*1.5 F#5*.5 E5 | E5 C5 E5 | D5*2 A4 | B4 D5*.5 B4*.5 G4 | E5 G5*.5 E5*.5 B4 | C5 B4*.5 C5*.5 A4 | D4 F#4 A4 |
      G4 B4 D5 | G5*1.5 A5*.5 B5 | C6 B5*.5 A5*.5 G5 | F#5 A5 D5 | E5 G5 B5 | A5*.5 G5*.5 E5 C5 | B4*.5 C5*.5 A4 F#4 | G4*3`,
      3,
    ),
    B = tune(
      `E5 B5 B5 | A5*.5 G5*.5 F#5 E5 | F#5 A5 A5 | G5*.5 F#5*.5 E5 D5 | E5 G5 G5 | F#5*.5 E5*.5 D5 C5 | B4 D5 G5 | F#5*2 - |
      E5 B5 B5 | C6*.5 B5*.5 A5 G5 | A5 D6 A5 | G5*.5 F#5*.5 E5 D5 | C5 E5 G5 | F#5 E5*.5 D5*.5 F#5 | G5*3 | G5 -*2`,
      3,
    ),
    C = tune(
      `G4*2 E5 | D5*2 B4 | A4*1.5 B4*.5 A4 | G4*2 - | E5*2 G5 | D5*2 B4 | C5*1.5 B4*.5 A4 | D5*2 - |
      G4*2 E5 | D5*2 G5 | F#5*1.5 E5*.5 D#5 | E5*2 B4 | C5 E5 G5 | F#5*1.5 E5*.5 D5 | G5*2 D5 | G4*2 -`,
      3,
    ),
    lute = S.track(st, I.pluck, { lv: -24, pan: -0.35, send: 0.2, opt: { t60: 1.6, dull: 0.25, pick: 0.12, ring: 0.7 }, loose: 0.008 }),
    lute2 = S.track(st, I.pluck, { lv: -23, pan: 0.38, send: 0.22, opt: { t60: 2.2, dull: 0.3, pick: 0.2, ring: 1 }, loose: 0.008 }),
    db = S.track(st, I.pluck, { lv: -23, pan: 0.05, send: 0.1, lp: 1800, opt: { t60: 1.2, dull: 0.5, pick: 0.3, ring: 0.5 } }),
    fid = S.track(st, I.fiddle, { lv: -20, pan: -0.15, send: 0.32, opt: { soft: 0.035 }, loose: 0.009 }),
    fid2 = S.track(st, I.fiddle, { lv: -26, pan: 0.25, send: 0.36, opt: { soft: 0.05 }, loose: 0.012 }),
    fl = S.track(st, I.flute, { lv: -20, pan: 0.2, send: 0.35, opt: { wood: 1 } }),
    box = S.track(st, I.reed, { lv: -28, pan: 0.1, send: 0.3, loose: 0.01 }),
    gl = S.track(st, I.glock, { lv: -29, pan: 0.45, send: 0.5 }),
    fr = S.track(st, I.frame, { lv: -26, send: 0.18 }),
    ji = S.track(st, I.jingle, { lv: -33, pan: 0.3, send: 0.2 });
  let prev = null;
  ch.forEach((c, b) => {
    prev = voice(c, 59, 3, prev);
    const soft = b >= 32,
      f = c.pcs[2] ?? c.pcs[1];
    db.note(b % 2 && ch[b - 1] === c ? above(f, 40) : above(c.bass, 38), b * 3, 1, soft ? 0.6 : 0.8);
    if (soft) prev.concat(prev[0] + 12, prev[1] + 12, prev[2] + 12).forEach((m, i) => lute2.note(m, b * 3 + i / 2, 1.5, 0.5));
    else
      for (const q of [1, 2])
        prev.forEach((m, i) => {
          lute.note(m + 12 * (i === 0), b * 3 + q + i * 0.018, 0.7, q === 1 ? 0.62 : 0.5);
        });
    prev.forEach((m) => ((b >= 16 && b < 32) || b >= 40 ? box.note(m, b * 3, 2.9, 0.42) : 0));
  });
  fid.line(A, { v: 0.7, slur: true });
  fl.line(
    A.filter((n) => n.at >= 24).map((n) => ({ ...n, m: n.m + 12 })),
    { v: 0.5 },
  );
  fl.line(B, { v: 0.66, from: 48 });
  fid2.line(
    B.map((n) => ({ ...n, m: n.m - (n.m % 12 === 11 || n.m % 12 === 4 ? 3 : 4) })).filter((n) => [0, 2, 4, 6, 7, 9, 11].includes(n.m % 12)),
    { v: 0.55, from: 48 },
  );
  fid.line(
    B.filter((n) => n.at >= 24),
    { v: 0.62, from: 48, slur: true },
  );
  fid.line(C, { v: 0.6, from: 96, slur: true });
  gl.line(
    C.filter((n) => n.d >= 1).map((n) => ({ ...n, m: n.m + 12 })),
    { v: 0.5, from: 96 },
  );
  fr.beat(['X...o.o.x.o.', 'x...o...x...'], 0, 32, 0.7);
  fr.beat('o.......g...', 32, 48, 0.6);
  ji.beat(['....x...x...', '....x...x.o.'], 16, 32, 0.7);
  return S;
}

// ---------------------------------------------------------------- Solskogen
function sol() {
  const S = new Song('sol', { bpm: 98, bars: 32, room: { t60: 2.3 } }),
    st = S.stem('calm', 32, -20),
    ch = chords('Dm Am C G | Dm Am Bb C | F C Gm Dm | Bb F C A'),
    A = tune(
      `D5*1.5 E5*.5 F5 A5 | E5*3 C5 | G5*1.5 F5*.5 E5 C5 | D5*3 - | D5*1.5 E5*.5 F5 A5 | C6*2 A5 E5 | F5*1.5 G5*.5 F5 D5 | E5*3 - |
      A5*2 C6 A5 | G5*2 E5*2 | Bb5*1.5 A5*.5 G5 D5 | F5*3 E5 | D5 F5 Bb5 A5 | A5*2 F5 C5 | E5*1.5 F5*.5 G5 E5 | C#5 E5*2 -`,
      4,
    ),
    B = tune(
      `D4*2 A4*2 | C5*1.5 B4*.5 A4*2 | G4 C5 E5 D5 | B4*3 G4 | A4 D5 F5 E5 | E5*2 C5*2 | D5*1.5 C5*.5 Bb4 F4 | G4*3 - |
      C5 F5 A5*1.5 G5*.5 | G5*2 E5 C5 | D5 G5 Bb5*1.5 A5*.5 | A5*2 F5*2 | F5*1.5 G5*.5 F5 D5 | C5 F5*2 A5 | G5*1.5 F5*.5 E5 D5 | E5 C#5*2 -`,
      4,
    ),
    harp = S.track(st, I.pluck, { lv: -23.5, pan: -0.32, send: 0.35, opt: { t60: 3, dull: 0.36, body: 0.6 }, loose: 0.007 }),
    lute = S.track(st, I.pluck, { lv: -27, pan: 0.4, send: 0.3, opt: { t60: 1.8, dull: 0.2, pick: 0.1, ring: 1 }, loose: 0.007 }),
    str = S.track(st, I.strings, { lv: -25, send: 0.4, opt: { att: 0.7, rel: 0.9, bright: 0.8 } }),
    low = S.track(st, I.strings, { lv: -25, send: 0.2, opt: { att: 0.25, rel: 0.5, bright: 0.6, voices: 4, wide: 0.3 } }),
    fl = S.track(st, I.flute, { lv: -20, pan: 0.12, send: 0.42 }),
    fid = S.track(st, I.fiddle, { lv: -20, pan: -0.15, send: 0.4 }),
    gl = S.track(st, I.glock, { lv: -31, pan: 0.5, send: 0.55 }),
    fr = S.track(st, I.frame, { lv: -27, send: 0.2 }),
    sh = S.track(st, I.shaker, { lv: -36, pan: -0.45, send: 0.15 });
  arp(S, harp, ch, {
    bars: 32,
    mid: 60,
    n: 6,
    steps: [
      [0, 2, 3, 4, 3, 5, 4, 2],
      [0, 2, 4, 3, 5, 3, 4, 2],
    ],
    v: 0.58,
    len: 1.5,
  });
  arp(S, lute, ch, { from: 8, bars: 8, mid: 67, n: 4, steps: [null, 2, null, 3, null, 1, 2, null], v: 0.5, len: 0.8 });
  arp(S, lute, ch, {
    from: 16,
    bars: 16,
    mid: 67,
    n: 4,
    steps: [
      [null, 2, 3, null, 1, null, 2, 3],
      [null, 3, null, 2, null, 3, 1, null],
    ],
    v: 0.52,
    len: 0.8,
  });
  pad(S, str, ch, { bars: 32, mid: 58, n: 4, v: 0.45, swellTo: 0.12 });
  bass(S, low, ch, {
    bars: 32,
    lo: 36,
    pat: [
      [
        [0, 3],
        [3, 1, 1],
      ],
      [[0, 4]],
    ],
    v: 0.55,
  });
  fl.line(A, { v: 0.68, slur: true });
  fid.line(B, { v: 0.66, from: 64, slur: true });
  fl.line(tune('-*4|-*2 E5 G5|-*4|-*2 D5 G5|-*4|-*2 A5 C6|-*4|C6 G5*2 -|-*4|-*2 G5 C6|-*4|D6*3 -|-*4|-*2 C6 F5|-*4|-*4', 4), {
    v: 0.5,
    from: 64,
  });
  gl.line(tune('-*3 A6|-*4|-*3 G6|-*4|-*3 F6|-*4|-*3 D6|-*4', 4), { v: 0.5, from: 32 });
  fr.beat(['x.....o.x.....o.', 'x.....o.x..o....'], 4, 32, 0.6);
  sh.beat('o.g.o.g.o.g.o.go', 8, 32, 0.7);

  const f = S.stem('fight', 16, -18);
  drive(S, f, ch, { lo: 38, mid: 62, low: 'R.00R.005.00R.88', high: ['0123212301232123', '..1.2.3...1.2.3.'], v: 0.75 });
  kit(S, f, 16, {
    big: ['X.....x...x.....', 'X.....x...x...o.'],
    small: ['....x..o....x.oo', '....x..o..o.x...'],
    tick: 'xgogxgogxgogxgox',
    clap: '..o...o...o...oo',
  });
  const h = S.track(f, I.brass, { lv: -25, pan: 0.2, send: 0.4, opt: { att: 0.12, open: 0.7 } });
  pad(S, h, ch.slice(8), { from: 8, bars: 8, mid: 58, n: 3, v: 0.6 });
  bossStem(S, ch, A, {
    up: -12,
    stab: [
      [
        [0, 1.4],
        [1.5, 0.4],
        [2, 1],
        [3, 0.4, 0.8],
        [3.5, 0.4],
      ],
      [
        [0, 2.8],
        [3, 0.9, 0.8],
      ],
    ],
    drums: { big: 'X..X..X.X..X..xx', small: 'x.oox.oox.oox.oo', snare: '....x..g....x.go' },
  });
  return S;
}

// ---------------------------------------------------------------- Soppmyra
function sopp() {
  const S = new Song('sopp', { bpm: 98, bars: 32, swing: 0.15, room: { t60: 2.8, damp: 3800 } }),
    st = S.stem('calm', 32, -20),
    ch = chords('Cm Cm Ab Ab | Fm Fm G7 G7 | Cm Eb Bb Fm | Ab Db G7 Cm'),
    end = `Eb5 C5*.5 Eb5*.5 G5*1.5 F5*.5 | Eb5*2 Bb4 - | D5*.5 F5*.5 Bb5 F5 D5 | C5*2 Ab4*2 | C5*.5 Eb5*.5 Ab5 G5 Eb5 | F5*1.5 Db5*.5 Ab4 F4 |
      G4*.5 B4*.5 D5*.5 F5*.5 D5 B4 | C5*3 -`,
    A = tune(
      `G4*.5 Ab4*.5 G4 C5 - | Eb5*.5 D5*.5 C5 G4*2 | Ab4*.5 C5*.5 Eb5 C5 - | D5*.5 C5*.5 Ab4 Eb4*2 | F4*.5 Ab4*.5 C5 F5*1.5 Eb5*.5 |
      C5*2 Ab4 - | B4*.5 D5*.5 F5 D5 B4 | G4*3 - | ${end}`,
      4,
    ),
    B = tune(
      `C5*3 D5*.5 Eb5*.5 | G5*2 C5*2 | Ab5*1.5 G5*.5 Eb5*2 | C5*3 - | F5 Ab5 C6*1.5 Ab5*.5 | F5*2 Eb5 C5 | D5*2 F5*2 | B4*3 - | ${end}`,
      4,
    ),
    ma = S.track(st, I.marimba, { lv: -22.5, pan: -0.3, send: 0.35 }),
    ma2 = S.track(st, I.marimba, { lv: -28, pan: 0.42, send: 0.45, dly: 0.75 }),
    pz = S.track(st, I.pluck, { lv: -23, send: 0.2, lp: 2400, opt: { t60: 0.7, dull: 0.5, pick: 0.35, ring: 0.3 } }),
    re = S.track(st, I.reed, { lv: -20, pan: -0.1, send: 0.4 }),
    fl = S.track(st, I.flute, { lv: -20.5, pan: 0.2, send: 0.5, opt: { wood: 1, breath: 1.5 } }),
    gs = S.track(st, I.glass, { lv: -26, send: 0.6 }),
    co = S.track(st, I.choir, { lv: -26, send: 0.6, hp: 140, opt: { vowel: 'mm', att: 1, rel: 1.2 } }),
    dr = S.track(st, I.wood, { lv: -31, pan: 0.3, send: 0.4 }),
    fr = S.track(st, I.frame, { lv: -27, send: 0.3 });
  arp(S, ma, ch, {
    bars: 32,
    mid: 60,
    n: 5,
    steps: [
      [0, null, 2, 3, null, 2, 4, null],
      [0, 2, null, 3, 4, null, 2, 1],
    ],
    v: 0.62,
    len: 0.5,
  });
  arp(S, ma2, ch, {
    from: 8,
    bars: 24,
    mid: 74,
    n: 4,
    steps: [
      [null, null, null, 2, null, null, 3, 1],
      [null, null, 1, null, null, 3, null, null],
    ],
    v: 0.5,
    len: 0.5,
  });
  bass(S, pz, ch, {
    bars: 32,
    lo: 36,
    pat: [
      [
        [0, 1],
        [1.5, 0.5, 0, 0.6],
        [2, 1, 1, 0.85],
      ],
      [
        [0, 1],
        [2, 1, 1, 0.85],
        [3.5, 0.5, 2, 0.6],
      ],
    ],
    v: 0.75,
  });
  pad(S, gs, ch, { bars: 32, mid: 67, n: 3, v: 0.6 });
  pad(S, co, ch, { from: 16, bars: 16, mid: 58, n: 3, v: 0.6 });
  re.line(A, { v: 0.62, slur: true });
  fl.line(B, { v: 0.62, from: 64, slur: true });
  re.line(
    B.filter((n) => n.at >= 32),
    { v: 0.5, from: 64, up: -12, slur: true },
  );
  dr.beat(['....o.....o.g...', '..g.o.....o...go'], 4, 32, 0.7, 760);
  fr.beat('x.......o.......', 8, 32, 0.6);

  const f = S.stem('fight', 16, -18);
  drive(S, f, ch, { lo: 36, mid: 60, low: 'R..00..5R..00.5.', high: ['0.2.1.2.0.2.3.2.', '3.2.1.2.3.2.1.0.'], v: 0.75, bright: 0.95 });
  kit(S, f, 16, {
    big: ['X......xX.......', 'X......x..x.....'],
    small: ['..o.x...o.o.x..o', '..o.x..oo.o.x.oo'],
    tick: 'x.ogx.ogx.ogx.og',
    clap: 'o..o..o.o..o..o.',
  });
  const m = S.track(f, I.marimba, { lv: -24, pan: 0.3, send: 0.3 });
  arp(S, m, ch, {
    mid: 67,
    n: 5,
    steps: [
      [0, 1, 2, 3, 4, 3, 2, 1],
      [4, 3, 2, 3, 1, 2, 0, 1],
    ],
    v: 0.7,
    len: 0.4,
  });
  bossStem(S, ch, A, {
    up: -12,
    vowel: 'oh',
    stab: [
      [
        [0, 0.9],
        [1.5, 0.4, 0.8],
        [2, 1.8],
      ],
      [
        [0, 0.9],
        [1.5, 0.4, 0.8],
        [2, 0.4],
        [3, 0.4],
        [3.5, 0.4],
      ],
    ],
    drums: { big: 'X..x..X...X..x..', small: 'x.o.x.oox.o.x.oo', snare: '....x.......x..g' },
  });
  return S;
}

// ---------------------------------------------------------------- Klokkegravlunden
function grav() {
  const S = new Song('grav', { bpm: 104, beats: 3, bars: 48, room: { t60: 4.2, damp: 4200 } }),
    st = S.stem('calm', 48, -21),
    ch = chords('Am Am F F | Dm Dm E E | Am C G Dm | F Bb E E | F G Am Am | Dm Bb E Am'),
    A = tune(
      `A4*2 C5 | E5*2 D5 | C5*2 A4 | F4*3 | D5*2 F5 | A5*2 F5 | E5*2 D5 | G#4*3 | A4 C5 E5 | G5*2 E5 | D5 B4 G4 | F5*2 D5 | C5 F5 A5 | Bb5*2 F5 |
      E5*2 G#5 | B5*3 | A5*2 C6 | B5*2 G5 | A5*1.5 G5*.5 E5 | C5*3 | D5 F5 A5 | D5 F5 Bb5 | G#5*2 B5 | A5*2 -`,
      3,
    ),
    mb = S.track(st, I.musicbox, { lv: -22, pan: 0.25, send: 0.55, loose: 0.012 }),
    mb2 = S.track(st, I.musicbox, { lv: -30, pan: -0.45, send: 0.7, loose: 0.014 }),
    ce = S.track(st, I.fiddle, { lv: -20.5, pan: -0.15, send: 0.5, lp: 3600, opt: { soft: 0.12 } }),
    str = S.track(st, I.strings, { lv: -25, send: 0.5, opt: { att: 1, rel: 1.4, bright: 0.6 } }),
    low = S.track(st, I.strings, { lv: -26, send: 0.3, opt: { att: 0.5, rel: 0.9, bright: 0.5, voices: 4, wide: 0.3 } }),
    co = S.track(st, I.choir, { lv: -24, send: 0.7, hp: 130, opt: { vowel: 'oo', att: 1, rel: 1.5 } }),
    be = S.track(st, I.tower, { lv: -26, pan: -0.2, send: 0.6, lp: 3800 }),
    hp = S.track(st, I.pluck, { lv: -25, pan: 0.35, send: 0.5, opt: { t60: 4, dull: 0.45, body: 0.4 } });
  mb.line(A, { v: 0.62, up: 12 });
  arp(S, mb2, ch, { bars: 24, mid: 76, n: 4, steps: [null, 1, 2], v: 0.45, len: 1 });
  arp(S, hp, ch, { from: 24, bars: 24, mid: 57, n: 6, steps: [0, 2, 3, 4, 5, 3], v: 0.55, len: 1.5 });
  ce.line(A, { v: 0.66, from: 72, up: -12, slur: true });
  mb.line(
    tune(
      '-*3|-*2 E6|-*3|-*2 C6|-*3|-*2 A6|-*3|-*2 E6|-*3|-*2 G6|-*3|-*2 F6|-*3|-*2 D6|-*3|-*2 B5|-*3|-*2 D6|-*3|-*2 E6|-*3|-*2 F6|-*3|-*3',
      3,
    ),
    { v: 0.5, from: 72 },
  );
  pad(S, str, ch, { bars: 48, mid: 55, n: 4, v: 0.42 });
  bass(S, low, ch, { bars: 48, lo: 33, pat: [[0, 3]], v: 0.5 });
  pad(S, co, ch, { from: 24, bars: 24, mid: 62, n: 3, v: 0.6 });
  for (const b of [0, 8, 16, 24, 32, 40]) be.note('A2', b * 3, 3, b % 24 ? 0.5 : 0.75);

  const f = S.stem('fight', 24, -18);
  drive(S, f, ch, { lo: 33, mid: 60, low: 'R.00R.0050R0', high: ['012321012321', '3.2.1.3.2.1.'], v: 0.75, bright: 0.95 });
  kit(S, f, 24, {
    big: ['X.....x...x.', 'X.....x.....'],
    small: ['....x...x.oo', '....x.o.x...'],
    tick: 'x.g.o.g.o.g.',
    snare: ['........x...', '....g...x.gg'],
  });
  const b = S.track(f, I.tower, { lv: -26, send: 0.4, lp: 3000 }),
    o = S.track(f, I.dulcimer, { lv: -26, pan: -0.35, send: 0.35 });
  for (let i = 0; i < 24; i += 4) b.note(above(ch[i].bass, 45), i * 3, 3, 0.7);
  arp(S, o, ch, {
    mid: 69,
    n: 4,
    steps: [
      [0, null, 2, 3, null, 2],
      [3, null, 1, 2, null, 0],
    ],
    v: 0.6,
    len: 0.6,
  });
  bossStem(S, ch, A, {
    up: -12,
    stab: [
      [
        [0, 0.9],
        [1, 0.4, 0.7],
        [2, 0.8, 0.9],
      ],
      [
        [0, 1.8],
        [2, 0.4, 0.8],
        [2.5, 0.4, 0.8],
      ],
    ],
    drums: { big: 'X..x..X.x.x.', small: 'x.oox.oox.oo', snare: ['....x...x.gg', '....x..gx.x.'] },
  });
  return S;
}

// ---------------------------------------------------------------- Glødegruva
function gloed() {
  const S = new Song('gloed', { bpm: 112, bars: 32, room: { t60: 2.6, damp: 4200 } }),
    st = S.stem('calm', 32, -20),
    ch = chords('E5 E5 F E5 | Em Dm F E5 | Am Am G F | Dm F B7 B7'),
    A = tune(
      `E4*1.5 F4*.5 E4 B3 | E4*3 - | F4*1.5 G4*.5 A4 F4 | E4*3 - | G4 A4*.5 B4*.5 B4*2 | A4 F4 D4*2 | F4 A4 C5 A4 | B4*3 - |
      C5*1.5 B4*.5 A4 E4 | A4*2 C5*2 | B4*1.5 A4*.5 G4 D4 | F4*2 A4*2 | D5*1.5 C5*.5 A4 F4 | A4 C5 F5*2 | D#5*1.5 E5*.5 F#5 D#5 | B4*3 -`,
      4,
    ),
    du = S.track(st, I.dulcimer, { lv: -22, pan: 0.2, send: 0.35 }),
    lt = S.track(st, I.pluck, { lv: -24, pan: -0.35, send: 0.25, opt: { t60: 1.1, dull: 0.2, pick: 0.08, ring: 0.6 } }),
    hn = S.track(st, I.brass, { lv: -22, pan: -0.15, send: 0.45, opt: { att: 0.12, open: 0.6 } }),
    fid = S.track(st, I.fiddle, { lv: -22, pan: 0.15, send: 0.4 }),
    str = S.track(st, I.strings, { lv: -26, send: 0.35, opt: { att: 0.6, rel: 0.8, bright: 0.6 } }),
    low = S.track(st, I.sub, { lv: -25, send: 0.08 }),
    lc = S.track(st, I.strings, { lv: -24, send: 0.2, opt: { att: 0.15, rel: 0.4, bright: 0.6, voices: 4, wide: 0.4 } }),
    an = S.track(st, hammer, { lv: -29, pan: 0.45, send: 0.6 }),
    ta = S.track(st, I.taiko, { lv: -24, pan: -0.1, send: 0.35 }),
    fr = S.track(st, I.frame, { lv: -27, pan: 0.15, send: 0.25 });
  arp(S, lt, ch, {
    bars: 32,
    mid: 55,
    n: 4,
    steps: [
      [0, null, 0, 1, null, 0, 2, null],
      [0, null, 0, 2, null, 1, 0, 1],
    ],
    v: 0.62,
    len: 0.5,
  });
  arp(S, du, ch, { from: 8, bars: 8, mid: 67, n: 4, steps: [null, null, 3, 2, null, 1, null, 2], v: 0.55, len: 1 });
  hn.line(A, { v: 0.6 });
  du.line(A, { v: 0.72, from: 64, up: 12 });
  fid.line(
    A.filter((n) => n.at >= 32),
    { v: 0.62, from: 64, slur: true },
  );
  pad(S, str, ch, { bars: 32, mid: 55, n: 3, v: 0.5 });
  bass(S, low, ch, { bars: 32, lo: 28, pat: [[0, 1.8]], v: 0.6 });
  bass(S, lc, ch, {
    bars: 32,
    lo: 28,
    pat: [
      [0, 1.5],
      [1.5, 0.5, 0, 0.8],
      [2, 2, 1, 0.85],
    ],
    v: 0.6,
  });
  an.beat(['....x.......x...', '....x.......x.o.'], 0, 32, 0.75);
  ta.beat(['x.....o.x.......', 'x.....o.x...o.o.'], 0, 32, 0.6);
  fr.beat('..o.g.o...o.g.oo', 8, 32, 0.6);

  const f = S.stem('fight', 16, -18);
  drive(S, f, ch, { lo: 28, mid: 59, low: 'R00R00R0R00Rb0R0', high: ['0..0..1.0..2..1.', '0.1.2.1.0.1.2.3.'], v: 0.8, bright: 1.15 });
  kit(S, f, 16, {
    big: 'X..x..x.X..x....',
    small: ['..o.x..o..o.x.oo', '..o.x..o..x.x.xx'],
    tick: 'xgogxgogxgogxgog',
    clap: 'o.oo..o.o.oo..o.',
  });
  const a2 = S.track(f, hammer, { lv: -27, pan: 0.4, send: 0.4 });
  a2.beat(['....x.......x...', '....x.......x.x.'], 0, 16, 0.8);
  bossStem(S, ch, A, {
    up: 0,
    v: 0.88,
    stab: [
      [
        [0, 0.4],
        [0.75, 0.4],
        [1.5, 0.9],
        [3, 0.4],
        [3.5, 0.4],
      ],
      [
        [0, 0.4],
        [0.75, 0.4],
        [1.5, 2.2],
      ],
    ],
    drums: { big: 'X..X..X.X..X..X.', small: 'xooxooxoxooxooxo', snare: '....x..g....x.xx' },
  });
  return S;
}
const NOTES = [523, 587, 494];
/** An anvil in the percussion section. */
function hammer(v, r) {
  return I.anvil(r.pick(NOTES) * 1.5, 0, v, r);
}

// ---------------------------------------------------------------- Avgrunnen
function avgrunn() {
  const S = new Song('avgrunn', { bpm: 84, bars: 32, room: { t60: 6, damp: 3600, mod: 2 } }),
    st = S.stem('calm', 32, -21),
    ch = chords('C#m C#m A A | Fm Fm C#m C#m | Am Am Dm Dm | Em Em G#7 G#7'),
    A = tune(
      `G#4*4 | C#5*2 D#5*2 | E5*4 | C#5*2 A4*2 | C5*4 | G#4*2 F4*2 | G#4*3 E4 | C#4*4 | A4*2 C5*2 | E5*4 | F5*2 D5*2 | A4*4 | G4*2 B4*2 | E5*4 |
      D#5*2 F#5*2 | G#5*2 -*2`,
      4,
    ),
    dr = S.track(st, I.glass, { lv: -23, send: 0.5, opt: { att: 2, rel: 2.5, dark: 1 } }),
    su = S.track(st, I.sub, { lv: -25, send: 0.1, opt: { att: 1, rel: 1, grit: 0.6 } }),
    co = S.track(st, I.choir, { lv: -24, send: 0.8, hp: 110, opt: { vowel: 'oh', att: 1.4, rel: 2 } }),
    so = S.track(st, I.choir, { lv: -21, pan: 0.15, send: 0.9, opt: { vowel: 'oo', voices: 3, att: 0.5, rel: 1.2, wide: 0.3 } }),
    ce = S.track(st, I.celesta, { lv: -26, pan: 0.35, send: 0.9, dly: 0.75 }),
    str = S.track(st, I.strings, { lv: -25, send: 0.6, opt: { att: 1.6, rel: 2, bright: 0.5 } }),
    fid = S.track(st, I.fiddle, { lv: -23, pan: -0.25, send: 0.8, lp: 3000, opt: { soft: 0.25 } }),
    be = S.track(st, I.tower, { lv: -26, send: 0.9, lp: 2200 }),
    od = S.track(st, I.odaiko, { lv: -25, send: 0.7 });
  pad(S, dr, ch, { bars: 32, mid: 55, n: 3, v: 0.7 });
  bass(S, su, ch, { bars: 32, lo: 25, pat: [[0, 4]], v: 0.6 });
  pad(S, str, ch, { bars: 32, mid: 50, n: 3, v: 0.5 });
  pad(S, co, ch.slice(8), { from: 8, bars: 8, mid: 57, n: 3, v: 0.6 });
  pad(S, co, ch, { from: 16, bars: 16, mid: 57, n: 4, v: 0.7 });
  so.line(A, { v: 0.62 });
  fid.line(A, { v: 0.6, up: -12, from: 64, slur: true });
  arp(S, ce, ch, {
    bars: 32,
    mid: 79,
    n: 5,
    steps: [
      [null, null, 4, null, 2, null, 3, null],
      [null, 1, null, null, null, 3, null, null],
    ],
    v: 0.5,
    len: 1,
    skip: 0.25,
  });
  for (const b of [0, 8, 16, 24]) be.note('C#2', b * 4, 4, 0.6);
  od.beat(['x...............', '..........o.o...'], 0, 32, 0.6);

  const f = S.stem('fight', 16, -18);
  drive(S, f, ch, { lo: 25, mid: 57, low: 'R.0.R.00R.0.R0b0', high: ['0.1.2.1.0.1.2.3.', '3210321032103210'], v: 0.78, bright: 0.95 });
  kit(S, f, 16, {
    big: ['X.....X...x.....', 'X.....X...x.x.x.'],
    small: ['x.oox.oox.oox.oo', 'x.oox.oox.ooxxoo'],
    tick: 'x.g.o.g.x.g.o.gg',
    clap: '......o.......o.',
  });
  const h = S.track(f, I.choir, { lv: -22, send: 0.6, hp: 130, opt: { vowel: 'ah', att: 0.15, rel: 0.5 } });
  let prev = null;
  ch.forEach((c, b) => {
    prev = voice(c, 60, 3, prev);
    for (const [at, d] of b % 2
      ? [
          [0, 0.5],
          [1.5, 0.5],
          [3, 0.9],
        ]
      : [[0, 2.5]])
      prev.forEach((m) => h.note(m, b * 4 + at, d, 0.75));
  });
  bossStem(S, ch, A, {
    up: -12,
    v: 0.88,
    stab: [
      [
        [0, 0.9],
        [1, 0.4],
        [1.5, 0.4],
        [2, 1.8],
      ],
      [
        [0, 0.9],
        [1.5, 0.4],
        [2, 0.4],
        [2.5, 0.4],
        [3, 0.9],
      ],
    ],
    drums: { big: 'X.x...X.X.x..xx.', small: 'xoooxoooxoooxxxx', snare: '....x..g....x.gg' },
  });
  return S;
}

export const SONGS = { title, town, sol, sopp, grav, gloed, avgrunn };
