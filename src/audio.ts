import { rnd } from './engine/util';

/** Everything is synthesised, so there are no audio files to download. */
export class Sound {
  private c?: AudioContext;
  private out!: GainNode;
  private mus!: GainNode;
  private nb!: AudioBuffer;
  private rv!: ConvolverNode;
  private next = 0;
  private step = 0;
  private last: Record<string, number> = {};
  intensity = 0;
  boss = false;
  private song = 0;
  private mv = 0.7;
  private sv = 0.85;
  private master!: GainNode;
  unlock() {
    if (this.c) {
      if (this.c.state !== 'running') void this.c.resume();
      return;
    }
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!A) return;
    const c = (this.c = new A());
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -14;
    lim.ratio.value = 6;
    lim.connect(c.destination);
    this.master = c.createGain();
    this.master.connect(lim);
    this.out = c.createGain();
    this.out.gain.value = 0.9 * this.sv;
    this.out.connect(this.master);
    this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.rv = c.createConvolver();
    const ir = c.createBuffer(2, c.sampleRate * 1.8, c.sampleRate);
    for (let k = 0; k < 2; k++) {
      const q = ir.getChannelData(k);
      for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2);
    }
    this.rv.buffer = ir;
    const rg = c.createGain();
    rg.gain.value = 0.35;
    this.rv.connect(rg).connect(this.master);
    this.mus = c.createGain();
    this.mus.gain.value = 0.42 * this.mv;
    this.mus.connect(this.master);
    const mr = c.createGain();
    mr.gain.value = 0.5;
    this.mus.connect(mr).connect(this.rv);
    const w = c.createBufferSource();
    w.buffer = this.nb;
    w.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 480;
    f.Q.value = 0.4;
    const g = c.createGain();
    g.gain.value = 0.035;
    const l = c.createOscillator(),
      lg = c.createGain();
    l.frequency.value = 0.13;
    lg.gain.value = 0.018;
    l.connect(lg).connect(g.gain);
    l.start();
    w.connect(f).connect(g).connect(this.out);
    w.start();
    this.next = c.currentTime + 0.2;
  }
  /** Sliders from 0 to 1 for music and effects. */
  volume(m: number, s: number) {
    this.mv = m;
    this.sv = s;
    if (this.c) {
      this.mus.gain.setTargetAtTime(0.42 * m, this.c.currentTime, 0.05);
      this.out.gain.setTargetAtTime(0.9 * s, this.c.currentTime, 0.05);
    }
  }
  music(i: number) {
    this.song = i;
    this.step = 0;
    this.boss = false;
  }
  private noise(
    t: number,
    dur: number,
    v: number,
    f0: number,
    f1: number,
    q = 1,
    type: BiquadFilterType = 'bandpass',
    wet = false,
    atk = 0.005,
  ) {
    const c = this.c!,
      s = c.createBufferSource();
    s.buffer = this.nb;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.out);
    if (wet) g.connect(this.rv);
    s.start(t, rnd(1.5));
    s.stop(t + dur + 0.02);
  }
  private tone(
    t: number,
    dur: number,
    v: number,
    f0: number,
    f1: number,
    type: OscillatorType = 'sine',
    wet = false,
    dst?: AudioNode,
    atk = 0.004,
  ) {
    const c = this.c!,
      o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dst ?? this.out);
    if (wet) g.connect(this.rv);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  play(n: string, v = 1, p = 1) {
    const c = this.c;
    if (!c || c.state !== 'running' || this.sv <= 0) return;
    const t = c.currentTime;
    if (t - (this.last[n] ?? -1) < 0.035) return;
    this.last[n] = t;
    p *= rnd(0.93, 1.07);
    switch (n) {
      case 'swing':
        this.noise(t, 0.2, 0.34 * v, 700 * p, 3200 * p, 1.3, 'bandpass', false, 0.07);
        break;
      case 'heavy':
        this.noise(t, 0.32, 0.45 * v, 320 * p, 1900 * p, 1.1, 'bandpass', true, 0.12);
        break;
      case 'hit':
        this.noise(t, 0.09, 0.5 * v, 2600 * p, 500, 0.8);
        this.tone(t, 0.16, 0.5 * v, 210 * p, 55, 'sine');
        this.noise(t + 0.02, 0.17, 0.4 * v, 900 * p, 240, 5);
        break;
      case 'crit':
        this.tone(t, 0.28, 0.22 * v, 1900 * p, 1500, 'triangle', true);
        this.tone(t, 0.22, 0.6 * v, 170, 40);
        break;
      case 'splat':
        for (let i = 0; i < 5; i++) this.noise(t + i * rnd(0.02, 0.05), 0.13, 0.33 * v, rnd(500, 1500) * p, rnd(150, 330), 7);
        this.tone(t, 0.25, 0.4 * v, 130 * p, 42);
        break;
      case 'hop':
        this.tone(t, 0.12, 0.22 * v, 170 * p, 360 * p);
        break;
      case 'land':
        this.noise(t, 0.1, 0.4 * v, 600 * p, 170, 4);
        this.tone(t, 0.1, 0.35 * v, 150 * p, 60);
        break;
      case 'spit':
        this.tone(t, 0.18, 0.2 * v, 600, 190);
        this.noise(t, 0.12, 0.2 * v, 1500, 500, 5);
        break;
      case 'step':
        this.noise(t, 0.05, 0.07 * v, 900 * p, 300, 1);
        break;
      case 'wade':
        this.noise(t, 0.2, 0.12 * v, 1600 * p, 500, 2);
        break;
      case 'dash':
        this.noise(t, 0.28, 0.4 * v, 2600, 380, 0.9, 'bandpass', true, 0.03);
        break;
      case 'boom':
        this.tone(t, 0.7, 0.95 * v, 120, 26, 'sine', true);
        this.noise(t, 0.6, 0.6 * v, 1300, 70, 0.6, 'lowpass', true);
        break;
      case 'wave':
        this.tone(t, 0.6, 0.22 * v, 420, 1300, 'sawtooth', true, undefined, 0.05);
        this.noise(t, 0.6, 0.35 * v, 900, 4200, 1, 'bandpass', true, 0.06);
        break;
      case 'zap':
        this.noise(t, 0.14, 0.4 * v, 6000, 1400, 0.7, 'highpass');
        this.tone(t, 0.12, 0.2 * v, 1400, 200, 'square');
        break;
      case 'coin':
        this.tone(t, 0.09, 0.14 * v, 1320 * p, 1320 * p, 'square');
        this.tone(t + 0.055, 0.22, 0.13 * v, 1980 * p, 1980 * p, 'square', true);
        break;
      case 'mat':
        this.tone(t, 0.13, 0.17 * v, 520 * p, 880 * p, 'triangle');
        break;
      case 'heal':
        [523, 659, 784].forEach((f, i) => this.tone(t + i * 0.06, 0.3, 0.13 * v, f, f, 'sine', true));
        break;
      case 'item':
        [659, 988].forEach((f, i) => this.tone(t + i * 0.08, 0.35, 0.16 * v, f * p, f * p, 'triangle', true));
        break;
      case 'legend':
        [392, 523, 659, 784, 1047, 1319].forEach((f, i) => {
          this.tone(t + i * 0.085, 1.1, 0.16 * v, f, f, 'triangle', true);
          this.tone(t + i * 0.085, 0.7, 0.05 * v, f * 2, f * 2, 'square', true);
        });
        break;
      case 'level':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(t + i * 0.09, 0.8, 0.18 * v, f, f, 'triangle', true));
        break;
      case 'hurt':
        this.noise(t, 0.16, 0.45 * v, 900, 180, 1);
        this.tone(t, 0.2, 0.4 * v, 190, 75, 'sawtooth');
        break;
      case 'die':
        [330, 262, 208, 165].forEach((f, i) => this.tone(t + i * 0.22, 0.9, 0.2 * v, f, f * 0.98, 'triangle', true));
        break;
      case 'horn':
        [147, 220].forEach((f, i) => this.tone(t + i * 0.28, 1.2, 0.15 * v, f, f, 'sawtooth', true, undefined, 0.12));
        break;
      case 'bolt':
        this.tone(t, 0.16, 0.17 * v, 900 * p, 320 * p, 'triangle', true);
        this.noise(t, 0.12, 0.16 * v, 3000 * p, 900, 1.4);
        break;
      case 'blink':
        this.tone(t, 0.22, 0.2 * v, 300, 1500, 'sine', true);
        this.noise(t, 0.2, 0.22 * v, 1200, 5200, 1, 'bandpass', true, 0.04);
        break;
      case 'fire':
        this.noise(t, 0.5, 0.5 * v, 420 * p, 1500 * p, 0.7, 'bandpass', true, 0.05);
        this.tone(t, 0.3, 0.3 * v, 150 * p, 60, 'sawtooth');
        break;
      case 'ice':
        for (let i = 0; i < 6; i++) this.tone(t + i * 0.028, 0.35, 0.09 * v, rnd(1700, 3600) * p, rnd(1200, 2400), 'triangle', true);
        this.noise(t, 0.3, 0.35 * v, 5200 * p, 1600, 0.9, 'highpass', true);
        break;
      case 'beam':
        this.tone(t, 0.3, 0.13 * v, 220 * p, 260 * p, 'sawtooth', true, undefined, 0.03);
        this.noise(t, 0.28, 0.16 * v, 2600 * p, 3400, 3, 'bandpass', true, 0.03);
        break;
      case 'bubble':
        this.tone(t, 1.0, 0.2 * v, 160, 640, 'sine', true, undefined, 0.2);
        this.tone(t, 1.0, 0.1 * v, 242, 960, 'triangle', true, undefined, 0.3);
        break;
      case 'chain':
        for (let i = 0; i < 6; i++) this.noise(t + i * 0.035, 0.06, 0.32 * v, rnd(2500, 5200), 1800, 6);
        break;
      case 'clank':
        this.tone(t, 0.14, 0.12 * v, 1250 * p, 1100 * p, 'square');
        this.noise(t, 0.09, 0.25 * v, 4200 * p, 2500, 4);
        break;
      case 'bones':
        for (let i = 0; i < 6; i++) this.tone(t + i * rnd(0.02, 0.05), 0.06, 0.2 * v, rnd(500, 1300) * p, 300, 'square');
        this.noise(t, 0.15, 0.35 * v, 1700 * p, 500, 2);
        break;
      case 'growl':
        this.tone(t, 0.5, 0.35 * v, 95 * p, 60 * p, 'sawtooth', true, undefined, 0.08);
        this.noise(t, 0.5, 0.25 * v, 420 * p, 210, 3, 'bandpass', true, 0.08);
        break;
      case 'roar':
        this.tone(t, 1.3, 0.5 * v, 120 * p, 48 * p, 'sawtooth', true, undefined, 0.12);
        this.tone(t, 1.2, 0.35 * v, 126 * p, 55 * p, 'square', true, undefined, 0.1);
        this.noise(t, 1.3, 0.55 * v, 900 * p, 180, 1.2, 'bandpass', true, 0.1);
        break;
      case 'screech':
        this.tone(t, 0.3, 0.13 * v, 1900 * p, 1100 * p, 'sawtooth', true);
        break;
      case 'ghost':
        this.tone(t, 0.9, 0.13 * v, 500 * p, 260 * p, 'sine', true, undefined, 0.2);
        this.tone(t, 0.9, 0.08 * v, 756 * p, 380 * p, 'sine', true, undefined, 0.25);
        break;
      case 'vanish':
        this.tone(t, 0.4, 0.15 * v, 700, 90, 'sine', true);
        this.noise(t, 0.35, 0.18 * v, 2400, 300, 1, 'bandpass', true);
        break;
      case 'rumble':
        this.noise(t, 0.9, 0.5 * v, 190 * p, 70, 1.2, 'lowpass', false, 0.15);
        break;
      case 'summon':
        [196, 233, 311].forEach((f, i) => this.tone(t + i * 0.07, 0.7, 0.13 * v, f * p, f * p * 1.02, 'sawtooth', true, undefined, 0.06));
        break;
      case 'charge':
        this.tone(t, 0.9, 0.17 * v, 110 * p, 520 * p, 'sawtooth', true, undefined, 0.5);
        break;
      case 'chime':
        [1, 2.01, 3.02].forEach((k, i) => this.tone(t, 0.9 - i * 0.2, (0.2 / (i + 1)) * v, 520 * p * k, 520 * p * k, 'sine', true));
        break;
      case 'wrong':
        [196, 185].forEach((f, i) => this.tone(t + i * 0.16, 0.4, 0.2 * v, f, f * 0.95, 'square', true));
        break;
      case 'bell':
        [1, 2.4, 3.9, 5.2].forEach((k, i) => this.tone(t, 2.6 - i * 0.5, (0.34 / (i + 1)) * v, 98 * p * k, 98 * p * k, 'sine', true));
        this.noise(t, 0.08, 0.3 * v, 2600, 800, 2);
        break;
      case 'steam':
        this.noise(t, 1.5, 0.6 * v, 5200, 1100, 0.5, 'highpass', true, 0.03);
        this.tone(t, 0.3, 0.4 * v, 140, 40);
        break;
      case 'gulp':
        this.tone(t, 0.26, 0.45 * v, 260, 70);
        this.tone(t + 0.14, 0.2, 0.3 * v, 110, 200);
        break;
      case 'rise':
        this.noise(t, 0.5, 0.35 * v, 150, 480, 1.5, 'bandpass', false, 0.12);
        break;
      case 'stagger':
        this.tone(t, 0.6, 0.7 * v, 200, 30, 'sine', true);
        [784, 988, 1175].forEach((f, i) => this.tone(t + 0.05 + i * 0.05, 0.7, 0.14 * v, f, f, 'triangle', true));
        break;
      case 'syn':
        this.tone(t, 0.35, 0.55 * v, 150, 36);
        [659, 988, 1319].forEach((f, i) => this.tone(t + i * 0.035, 0.6, 0.13 * v, f * p, f * p, 'triangle', true));
        this.noise(t, 0.25, 0.35 * v, 3200 * p, 700, 0.9, 'bandpass', true);
        break;
      case 'perfect':
        [1175, 1568, 2093].forEach((f, i) => this.tone(t + i * 0.04, 0.5, 0.12 * v, f, f, 'sine', true));
        this.noise(t, 0.3, 0.2 * v, 5000, 900, 1, 'bandpass', true);
        break;
      case 'tick':
        this.tone(t, 0.1, 0.15 * v, 880 * p, 880 * p, 'triangle', true);
        break;
      case 'ultready':
        [523, 784, 1047, 1568].forEach((f, i) => this.tone(t + i * 0.06, 0.7, 0.12 * v, f, f, 'triangle', true));
        break;
      case 'ultcharge':
        this.tone(t, 0.75, 0.32 * v, 70 * p, 420 * p, 'sawtooth', true, undefined, 0.55);
        this.noise(t, 0.75, 0.3 * v, 300 * p, 4200 * p, 1, 'bandpass', true, 0.6);
        break;
      case 'doom':
        this.tone(t, 1.6, 1.0 * v, 95, 20, 'sine', true);
        this.noise(t, 1.4, 0.8 * v, 2200, 60, 0.5, 'lowpass', true);
        [131, 196, 262].forEach((f) => this.tone(t, 1.6, 0.12 * v, f, f, 'sawtooth', true));
        break;
      case 'epic':
        [440, 554, 659, 880].forEach((f, i) => this.tone(t + i * 0.07, 0.8, 0.14 * v, f, f, 'triangle', true));
        break;
      case 'chest':
        this.noise(t, 0.3, 0.3 * v, 300, 900, 4);
        [392, 494, 587, 784, 988].forEach((f, i) => this.tone(t + 0.15 + i * 0.07, 0.8, 0.13 * v, f, f, 'triangle', true));
        break;
      case 'buy':
        [784, 1175].forEach((f, i) => this.tone(t + i * 0.07, 0.3, 0.14 * v, f, f, 'square', true));
        this.noise(t, 0.08, 0.2 * v, 5200, 3000, 4);
        break;
      case 'anvil':
        for (const k of [0, 0.22]) {
          this.tone(t + k, 0.7, 0.2 * v, 1480, 1460, 'triangle', true);
          this.tone(t + k, 0.4, 0.12 * v, 2960, 2900, 'square', true);
          this.noise(t + k, 0.05, 0.4 * v, 4200, 2000, 2);
        }
        break;
      case 'reveal':
        this.tone(t, 0.3, 0.2 * v, 330 * p, 660 * p, 'triangle', true);
        this.noise(t, 0.15, 0.2 * v, 3800, 1200, 2);
        break;
      case 'ui':
        this.tone(t, 0.06, 0.1 * v, 700, 900, 'square');
        break;
    }
  }
  /** Six generative pieces, one per place. Drums follow the fight and every key drifts darker than the last. */
  update() {
    const c = this.c;
    if (!c || c.state !== 'running') return;
    if (this.next < c.currentTime - 1) this.next = c.currentTime + 0.05;
    const G = SONGS[this.song] ?? SONGS[0],
      bpm = G.bpm * (this.boss ? 1.14 : 1),
      S = 60 / bpm / 4;
    while (this.next < c.currentTime + 0.15) {
      const t = this.next,
        s = this.step++,
        b = s % 16,
        bar = Math.floor(s / 16),
        ch = G.bars[Math.floor(bar / 2) % G.bars.length].map((n) => 440 * Math.pow(2, (n - 69) / 12)),
        k = Math.max(this.intensity, this.boss ? 0.85 : 0);
      if (s % 32 === 0)
        for (const f of ch) {
          this.tone(t, S * 34, 0.07, f, f * 1.002, G.pad, false, this.mus, 0.7);
          if (G.dark) this.tone(t, S * 34, 0.05 * G.dark, f * 0.5 * 1.006, f * 0.5, 'sawtooth', false, this.mus, 1.2);
        }
      if (b % 4 === 0 || (k > 0.3 && b % 4 === 3))
        this.tone(t, 0.26, 0.34 * (0.35 + k * 0.6), ch[0] / 2, ch[0] / 2, G.bass, false, this.mus);
      if (k > 0.15 && (b === 0 || b === 6 || b === 10)) this.tone(t, 0.22, 0.75 * k, 125, 38, 'sine', false, this.mus);
      if (this.boss && b % 2 === 0) this.tone(t, 0.12, 0.12, ch[0] / 2, ch[0] / 2, 'sawtooth', false, this.mus);
      if (k > 0.35 && (b === 4 || b === 12)) this.hat(t, 0.12, 0.22 * k, 1900);
      if (k > 0.5 && b % 2 === 1) this.hat(t, 0.04, 0.07 * k, 6500);
      const arp = [0, 2, 1, 2, 0, 1, 2, 1][Math.floor(s / 2) % 8];
      if (s % 2 === 0 && (bar % 4 > 0 || k > 0.4) && Math.random() < G.busy + k * 0.4)
        this.tone(t, 0.5, 0.085, ch[arp] * (Math.random() < 0.25 ? 4 : 2), ch[arp] * 2, G.lead, false, this.mus);
      if (G.bell && s % 64 === 32)
        [1, 2.4, 3.9].forEach((q, i) => this.tone(t, 3 - i * 0.7, 0.12 / (i + 1), 98 * q, 98 * q, 'sine', false, this.mus));
      if (k < 0.2 && G.birds && Math.random() < 0.02) {
        const f = rnd(2400, 3600);
        for (let i = 0; i < 3; i++) this.tone(t + i * 0.09, 0.07, 0.02, f, f * rnd(0.85, 1.2), 'sine', true);
      }
      this.next += S;
    }
  }
  private hat(t: number, dur: number, v: number, f: number) {
    const c = this.c!,
      s = c.createBufferSource();
    s.buffer = this.nb;
    const q = c.createBiquadFilter();
    q.type = 'highpass';
    q.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(q).connect(g).connect(this.mus);
    s.start(t, rnd(1.5));
    s.stop(t + dur + 0.02);
  }
}
interface Song {
  bpm: number;
  bars: number[][];
  pad: OscillatorType;
  bass: OscillatorType;
  lead: OscillatorType;
  busy: number;
  dark: number;
  birds?: boolean;
  bell?: boolean;
}
const SONGS: Song[] = [
  {
    bpm: 84,
    bars: [
      [53, 57, 60],
      [50, 53, 57],
      [46, 50, 53],
      [48, 52, 55],
    ],
    pad: 'triangle',
    bass: 'triangle',
    lead: 'triangle',
    busy: 0.6,
    dark: 0,
    birds: true,
  },
  {
    bpm: 104,
    bars: [
      [50, 53, 57],
      [46, 50, 53],
      [48, 52, 55],
      [45, 50, 52],
    ],
    pad: 'triangle',
    bass: 'triangle',
    lead: 'sine',
    busy: 0.55,
    dark: 0,
    birds: true,
  },
  {
    bpm: 98,
    bars: [
      [49, 52, 56],
      [47, 50, 54],
      [45, 49, 52],
      [44, 47, 52],
    ],
    pad: 'sine',
    bass: 'triangle',
    lead: 'triangle',
    busy: 0.5,
    dark: 0.4,
  },
  {
    bpm: 90,
    bars: [
      [45, 48, 52],
      [41, 45, 48],
      [40, 44, 47],
      [45, 48, 51],
    ],
    pad: 'triangle',
    bass: 'sine',
    lead: 'sine',
    busy: 0.35,
    dark: 0.8,
    bell: true,
  },
  {
    bpm: 116,
    bars: [
      [40, 43, 47],
      [41, 45, 48],
      [40, 43, 47],
      [38, 41, 46],
    ],
    pad: 'sawtooth',
    bass: 'sawtooth',
    lead: 'triangle',
    busy: 0.4,
    dark: 0.7,
  },
  {
    bpm: 80,
    bars: [
      [37, 40, 43],
      [36, 39, 42],
      [38, 41, 44],
      [35, 38, 41],
    ],
    pad: 'sine',
    bass: 'sawtooth',
    lead: 'sine',
    busy: 0.25,
    dark: 1.3,
    bell: true,
  },
];
