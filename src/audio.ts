import { rnd } from './engine/util';

/** Everything is synthesised, so there are no audio files to download. */
export class Sound {
  private c?: AudioContext; private out!: GainNode; private mus!: GainNode; private nb!: AudioBuffer; private rv!: ConvolverNode; private next = 0; private step = 0; private last: Record<string, number> = {}; intensity = 0; muted = false;
  unlock() {
    if (this.c) { if (this.c.state !== 'running') void this.c.resume(); return; } const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!A) return; const c = (this.c = new A());
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.connect(c.destination); this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.85; this.out.connect(lim); this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.rv = c.createConvolver(); const ir = c.createBuffer(2, c.sampleRate * 1.8, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); } this.rv.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.35; this.rv.connect(rg).connect(this.out); this.mus = c.createGain(); this.mus.gain.value = 0.32; this.mus.connect(this.out); this.mus.connect(this.rv);
    const w = c.createBufferSource(); w.buffer = this.nb; w.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = 0.4; const g = c.createGain(); g.gain.value = 0.035; const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.13; lg.gain.value = 0.018; l.connect(lg).connect(g.gain); l.start(); w.connect(f).connect(g).connect(this.out); w.start(); this.next = c.currentTime + 0.2;
  }
  mute(m: boolean) { this.muted = m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : 0.85, this.c.currentTime, 0.03); }
  private noise(t: number, dur: number, v: number, f0: number, f1: number, q = 1, type: BiquadFilterType = 'bandpass', wet = false, atk = 0.005) { const c = this.c!, s = c.createBufferSource(); s.buffer = this.nb; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(this.out); if (wet) g.connect(this.rv); s.start(t, rnd(1.5)); s.stop(t + dur + 0.02); }
  private tone(t: number, dur: number, v: number, f0: number, f1: number, type: OscillatorType = 'sine', wet = false, dst?: AudioNode, atk = 0.004) { const c = this.c!, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(10, f1), t + dur); const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(dst ?? this.out); if (wet) g.connect(this.rv); o.start(t); o.stop(t + dur + 0.02); }
  play(n: string, v = 1, p = 1) {
    const c = this.c; if (!c || c.state !== 'running' || this.muted) return; const t = c.currentTime; if (t - (this.last[n] ?? -1) < 0.035) return; this.last[n] = t; p *= rnd(0.93, 1.07);
    switch (n) {
      case 'swing': this.noise(t, 0.2, 0.34 * v, 700 * p, 3200 * p, 1.3, 'bandpass', false, 0.07); break;
      case 'heavy': this.noise(t, 0.32, 0.45 * v, 320 * p, 1900 * p, 1.1, 'bandpass', true, 0.12); break;
      case 'hit': this.noise(t, 0.09, 0.5 * v, 2600 * p, 500, 0.8); this.tone(t, 0.16, 0.5 * v, 210 * p, 55, 'sine'); this.noise(t + 0.02, 0.17, 0.4 * v, 900 * p, 240, 5); break;
      case 'crit': this.tone(t, 0.28, 0.22 * v, 1900 * p, 1500, 'triangle', true); this.tone(t, 0.22, 0.6 * v, 170, 40); break;
      case 'splat': for (let i = 0; i < 5; i++) this.noise(t + i * rnd(0.02, 0.05), 0.13, 0.33 * v, rnd(500, 1500) * p, rnd(150, 330), 7); this.tone(t, 0.25, 0.4 * v, 130 * p, 42); break;
      case 'hop': this.tone(t, 0.12, 0.22 * v, 170 * p, 360 * p); break;
      case 'land': this.noise(t, 0.1, 0.4 * v, 600 * p, 170, 4); this.tone(t, 0.1, 0.35 * v, 150 * p, 60); break;
      case 'spit': this.tone(t, 0.18, 0.2 * v, 600, 190); this.noise(t, 0.12, 0.2 * v, 1500, 500, 5); break;
      case 'step': this.noise(t, 0.05, 0.07 * v, 900 * p, 300, 1); break;
      case 'wade': this.noise(t, 0.2, 0.12 * v, 1600 * p, 500, 2); break;
      case 'dash': this.noise(t, 0.28, 0.4 * v, 2600, 380, 0.9, 'bandpass', true, 0.03); break;
      case 'boom': this.tone(t, 0.7, 0.95 * v, 120, 26, 'sine', true); this.noise(t, 0.6, 0.6 * v, 1300, 70, 0.6, 'lowpass', true); break;
      case 'wave': this.tone(t, 0.6, 0.22 * v, 420, 1300, 'sawtooth', true, undefined, 0.05); this.noise(t, 0.6, 0.35 * v, 900, 4200, 1, 'bandpass', true, 0.06); break;
      case 'zap': this.noise(t, 0.14, 0.4 * v, 6000, 1400, 0.7, 'highpass'); this.tone(t, 0.12, 0.2 * v, 1400, 200, 'square'); break;
      case 'coin': this.tone(t, 0.09, 0.14 * v, 1320 * p, 1320 * p, 'square'); this.tone(t + 0.055, 0.22, 0.13 * v, 1980 * p, 1980 * p, 'square', true); break;
      case 'mat': this.tone(t, 0.13, 0.17 * v, 520 * p, 880 * p, 'triangle'); break;
      case 'heal': [523, 659, 784].forEach((f, i) => this.tone(t + i * 0.06, 0.3, 0.13 * v, f, f, 'sine', true)); break;
      case 'item': [659, 988].forEach((f, i) => this.tone(t + i * 0.08, 0.35, 0.16 * v, f * p, f * p, 'triangle', true)); break;
      case 'legend': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => { this.tone(t + i * 0.085, 1.1, 0.16 * v, f, f, 'triangle', true); this.tone(t + i * 0.085, 0.7, 0.05 * v, f * 2, f * 2, 'square', true); }); break;
      case 'level': [523, 659, 784, 1047].forEach((f, i) => this.tone(t + i * 0.09, 0.8, 0.18 * v, f, f, 'triangle', true)); break;
      case 'hurt': this.noise(t, 0.16, 0.45 * v, 900, 180, 1); this.tone(t, 0.2, 0.4 * v, 190, 75, 'sawtooth'); break;
      case 'die': [330, 262, 208, 165].forEach((f, i) => this.tone(t + i * 0.22, 0.9, 0.2 * v, f, f * 0.98, 'triangle', true)); break;
      case 'horn': [147, 220].forEach((f, i) => this.tone(t + i * 0.28, 1.2, 0.15 * v, f, f, 'sawtooth', true, undefined, 0.12)); break;
      case 'ui': this.tone(t, 0.06, 0.1 * v, 700, 900, 'square'); break;
    }
  }
  /** A generative D-dorian piece whose drums follow how crowded the arena is. */
  update() {
    const c = this.c; if (!c || c.state !== 'running') return; if (this.next < c.currentTime - 1) this.next = c.currentTime + 0.05; const S = 60 / 104 / 4; const bars = [[146.8, 174.6, 220], [116.5, 146.8, 174.6], [130.8, 164.8, 196], [110, 146.8, 164.8]];
    while (this.next < c.currentTime + 0.15) { const t = this.next, s = this.step++, b = s % 16, bar = Math.floor(s / 16), ch = bars[Math.floor(bar / 2) % 4], k = this.intensity;
      if (s % 32 === 0) for (const f of ch) this.tone(t, S * 34, 0.075, f, f * 1.002, 'triangle', false, this.mus, 0.7);
      if (b % 4 === 0 || (k > 0.3 && b % 4 === 3)) this.tone(t, 0.24, 0.32 * (0.35 + k * 0.6), ch[0] / 2, ch[0] / 2, 'triangle', false, this.mus);
      if (k > 0.15 && (b === 0 || b === 6 || b === 10)) this.tone(t, 0.22, 0.65 * k, 125, 38, 'sine', false, this.mus); if (k > 0.35 && (b === 4 || b === 12)) this.noise(t, 0.12, 0.07 * k, 1900, 700, 0.8);
      const arp = [0, 2, 1, 2, 0, 1, 2, 1][Math.floor(s / 2) % 8]; if (s % 2 === 0 && (bar % 4 > 0 || k > 0.4) && Math.random() < 0.55 + k * 0.4) this.tone(t, 0.5, 0.085, ch[arp] * (Math.random() < 0.25 ? 4 : 2), ch[arp] * 2, 'sine', false, this.mus);
      if (k < 0.2 && Math.random() < 0.02) { const f = rnd(2400, 3600); for (let i = 0; i < 3; i++) this.tone(t + i * 0.09, 0.07, 0.02, f, f * rnd(0.85, 1.2), 'sine', true); } this.next += S; }
  }
}
