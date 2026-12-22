import { YAW } from './engine/pipeline';
import { clamp, rnd } from './engine/util';
import MAP from './audio-map.json';

/**
 * Plays what tools/audio has rendered. Every sound is one buffer source, so a crowded fight costs next to nothing.
 * Music comes in stems of the same tempo and key: a calm one always runs, fight and boss stems fade in over it.
 */
const FILES = import.meta.glob<string>('./assets/audio/*.mp3', { query: '?url', import: 'default', eager: true });
const url = (n: string) => FILES[`./assets/audio/${n}.mp3`];

type Stem = 'calm' | 'fight' | 'boss';
type Take = [at: number, length: number];
const SONGS = MAP.songs as Record<string, Partial<Record<Stem, number>> & { beat: number }>,
  AMB = MAP.amb as Record<string, number>,
  FX = MAP.sfx as unknown as Record<string, [sheet: number, ...takes: Take[]]>;

/** What is underfoot. */
const GROUND: Record<string, string> = {
  town: 'step_stone',
  sol: 'step_grass',
  sopp: 'step_mud',
  grav: 'step_gravel',
  gloed: 'step_stone',
  avgrunn: 'step_stone',
  frost: 'step_gravel',
  hav: 'step_mud',
  sand: 'step_gravel',
  storm: 'step_stone',
  krone: 'step_stone',
  title: 'step_grass',
};
/** Sounds with a melody keep their pitch; everything else varies a little each time. */
const TUNED = new Set('coin mat heal item epic legend level chest tick talent ultready victory start horn bell chime die holy'.split(' '));
/** Moments the music steps aside for: how far down, and for how long. */
const DUCK: Record<string, [number, number]> = {
  doom: [0.35, 1.2],
  meteor: [0.5, 0.8],
  thunder: [0.5, 0.8],
  execute: [0.5, 0.5],
  stagger: [0.5, 0.6],
  legend: [0.3, 2.4],
  level: [0.45, 1.3],
  victory: [0.12, 4.2],
  die: [0.25, 2.6],
  roar: [0.6, 0.9],
  start: [0.3, 1.6],
};
const VOICES = 26;

interface Voice {
  n: string;
  s: AudioBufferSourceNode;
  g: GainNode;
  v: number;
  t: number;
  end: number;
}
interface Loop {
  s: AudioBufferSourceNode;
  g: GainNode;
}
/** The piece and the ambience of one place. */
interface Scene {
  id: string;
  out: GainNode;
  t0: number;
  stems: Partial<Record<Stem, Loop>>;
  amb?: Loop;
  level: Partial<Record<Stem, number>>;
}

export class Sound {
  private c?: AudioContext;
  private low?: OfflineAudioContext;
  private fx!: GainNode;
  private mus!: GainNode;
  private amb!: GainNode;
  private duck!: GainNode;
  private tone!: BiquadFilterNode;
  private sheets: { b: AudioBuffer; off: number }[] = [];
  private raw = new Map<string, Promise<ArrayBuffer | null>>();
  private voices: Voice[] = [];
  private last: Record<string, number> = {};
  private take: Record<string, number> = {};
  private place = '';
  private cur?: Scene;
  private mv = 0.7;
  private sv = 0.85;
  private av = 0.7;
  private open = 1;
  private beat = 0;
  private tick = 0;
  /** 0 to 1: how much of a fight is going on. */
  intensity = 0;
  boss = false;
  /** Near death: the music sinks under water and the heart is heard. */
  weak = false;
  /** A menu is in front of the game. */
  muffled = false;
  /** Where the listener stands. Sounds with a place are panned and fade from here. */
  ear = { x: 0, z: 0 };

  constructor(private lean = false) {
    // Safari only counts the end of a touch as a gesture, others the start. Any of them will do.
    const go = () => this.unlock();
    for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, go, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.c?.suspend();
      else this.unlock();
    });
    // Fetch, but do not decode, what the first tap will need.
    void this.get('fx');
    void this.get('fx-big');
  }

  unlock() {
    if (this.c) {
      if (this.c.state !== 'running' && !document.hidden) void this.c.resume().catch(() => 0);
      return;
    }
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!A) return;
    const c = (this.c = new A({ latencyHint: 'interactive' })),
      gain = (v: number, to: AudioNode) => {
        const g = c.createGain();
        g.gain.value = v;
        g.connect(to);
        return g;
      };
    this.session();
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -7;
    lim.knee.value = 6;
    lim.ratio.value = 12;
    lim.attack.value = 0.002;
    lim.release.value = 0.14;
    // Browsers add make-up gain after a compressor. This takes it back, so a full screen of blows never clips.
    lim.connect(gain(0.78, c.destination));
    this.fx = gain(this.sv, lim);
    this.amb = gain(this.av, lim);
    this.mus = gain(this.mv, lim);
    this.tone = c.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 20000;
    this.tone.Q.value = 0.5;
    this.tone.connect(this.mus);
    this.duck = gain(1, this.tone);
    void c.resume().catch(() => 0);
    void this.sheet(0, 'fx');
    void this.sheet(1, 'fx-big');
    if (this.place) this.enter(this.place);
  }
  /** iPhones mute web audio with the ring switch unless the page says it plays media. With the music off we stay polite. */
  private session() {
    const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (s)
      try {
        s.type = this.mv > 0 ? 'playback' : 'ambient';
      } catch {
        /* not allowed here */
      }
  }
  /** Sliders from 0 to 1 for music, effects and surroundings. */
  volume(m: number, s: number, a = 0.7) {
    this.mv = m;
    this.sv = s;
    this.av = a;
    if (!this.c) return;
    this.session();
    this.to(this.mus, m, 0.05);
    this.to(this.fx, s, 0.05);
    this.to(this.amb, a, 0.05);
  }
  private to(g: GainNode, v: number, k: number) {
    g.gain.setTargetAtTime(v, this.c!.currentTime, k);
  }

  // ------------------------------------------------------------------ files
  private get(n: string) {
    let p = this.raw.get(n);
    if (!p) {
      p = fetch(url(n))
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .catch(() => null)
        .then((b) => {
          if (!b) this.raw.delete(n);
          return b;
        });
      this.raw.set(n, p);
    }
    return p;
  }
  private async decode(n: string) {
    const b = await this.get(n);
    this.raw.delete(n); // decoding empties it, and the browser cache keeps the file
    if (!b) return null;
    try {
      return await (this.lean ? this.small() : this.c!).decodeAudioData(b);
    } catch {
      return null;
    }
  }
  /**
   * Decoded sound is the largest thing the game keeps in memory, and phones close pages that use too much. The files
   * hold next to nothing above 16 kHz, so a phone keeps them at 32 kHz instead of 48.
   */
  private small() {
    return (this.low ??= new OfflineAudioContext(2, 1, 32000));
  }
  /** Decoders shift MP3 by different amounts. The click at 0.1 s tells by how much. */
  private async sheet(i: number, n: string) {
    const b = await this.decode(n);
    if (!b) return;
    const d = b.getChannelData(0);
    let at = 0;
    for (let k = 1; k < b.sampleRate * 0.24; k++) if (Math.abs(d[k]) > Math.abs(d[at])) at = k;
    this.sheets[i] = { b, off: at / b.sampleRate - 0.1 };
  }

  // ------------------------------------------------------------------ places
  /** Move to a place: its music and ambience fade in, the old ones out. */
  scene(id: string) {
    if (id === this.place) return;
    this.place = id;
    this.boss = false;
    this.intensity = 0;
    if (this.c) this.enter(id);
  }
  private enter(id: string) {
    const c = this.c!,
      old = this.cur,
      out = c.createGain();
    out.connect(this.duck);
    const S: Scene = (this.cur = { id, out, t0: 0, stems: {}, level: {} });
    if (old) {
      this.to(old.out, 0, 0.45);
      if (old.amb) this.to(old.amb.g, 0, 0.45);
      setTimeout(
        () => {
          for (const l of [...Object.values(old.stems), old.amb]) {
            l?.s.stop();
            l?.s.disconnect();
            l?.g.disconnect();
          }
          old.stems = {};
          old.amb = undefined;
          old.out.disconnect();
        },
        this.lean ? 1500 : 2600,
      );
    }
    // A phone lets go of the old music before it unpacks the new.
    if (old && this.lean) setTimeout(() => this.cur === S && void this.fill(S), 1600);
    else void this.fill(S);
  }
  private async fill(S: Scene) {
    const c = this.c!,
      song = SONGS[S.id];
    if (AMB[S.id]) {
      const b = await this.decode('amb-' + S.id);
      if (this.cur !== S) return;
      if (b) {
        S.amb = this.loop(b, AMB[S.id], this.amb, 0);
        this.to(S.amb.g, 1, 0.8);
      }
    }
    for (const k of ['calm', 'fight', 'boss'] as Stem[]) {
      const len = song?.[k];
      if (!len) continue;
      const b = await this.decode(`${S.id}-${k}`);
      if (this.cur !== S) return;
      if (!b) continue;
      const now = c.currentTime + 0.06;
      if (!S.t0) S.t0 = now;
      S.stems[k] = this.loop(b, len, S.out, (now - S.t0) % len, now);
      S.level[k] = 0;
    }
  }
  private loop(b: AudioBuffer, len: number, to: AudioNode, at: number, when = 0): Loop {
    const s = this.c!.createBufferSource(),
      g = this.c!.createGain();
    s.buffer = b;
    s.loop = true;
    s.loopStart = MAP.pre;
    s.loopEnd = MAP.pre + len;
    g.gain.value = 0;
    s.connect(g).connect(to);
    s.start(when, MAP.pre + at);
    return { s, g };
  }

  // ------------------------------------------------------------------ effects
  /** Name, volume, pitch, and where it happens if it has a place in the world. */
  play(n: string, v = 1, p = 1, at?: { x: number; z: number }) {
    const c = this.c;
    if (!c || c.state !== 'running' || this.sv <= 0) return;
    if (n === 'step') n = GROUND[this.place] ?? 'step_stone';
    const def = FX[n],
      sh = def && this.sheets[def[0]];
    if (!sh) {
      if (import.meta.env.DEV && !def && !(n in this.last)) console.warn('No sound called', n);
      if (!def) this.last[n] = 0;
      return;
    }
    const t = c.currentTime;
    if (t - (this.last[n] ?? -1) < (def[0] ? 0.09 : 0.035)) return;
    let pan = 0;
    if (at) {
      const dx = at.x - this.ear.x,
        dz = at.z - this.ear.z,
        d = Math.hypot(dx, dz);
      if (d > 45) return;
      v /= 1 + (d / 16) ** 2;
      pan = clamp((dx * Math.cos(YAW) - dz * Math.sin(YAW)) / 13, -0.75, 0.75);
    }
    if (v < 0.02 || !this.room(n, v, t)) return;
    this.last[n] = t;
    const takes = def.length - 1;
    let i = Math.floor(rnd(takes));
    if (takes > 1 && i === this.take[n]) i = (i + 1) % takes;
    this.take[n] = i;
    const [from, len] = def[i + 1] as Take,
      s = c.createBufferSource(),
      g = c.createGain();
    s.buffer = sh.b;
    s.playbackRate.value = clamp(p, 0.4, 2.5) * (TUNED.has(n) ? 1 : rnd(0.96, 1.04));
    g.gain.value = Math.min(1.4, v) * (TUNED.has(n) ? 1 : rnd(0.9, 1.05));
    s.connect(g);
    if (pan && c.createStereoPanner) {
      const q = c.createStereoPanner();
      q.pan.value = pan;
      g.connect(q).connect(this.fx);
      s.onended = () => q.disconnect();
    } else g.connect(this.fx);
    s.start(t, from + sh.off, len + 0.02);
    this.voices.push({ n, s, g, v, t, end: t + len / s.playbackRate.value });
    const k = DUCK[n];
    if (k && v > 0.45) {
      const a = this.duck.gain;
      a.cancelScheduledValues(t);
      a.setTargetAtTime(k[0], t, 0.04);
      a.setTargetAtTime(1, t + k[1], 0.45);
    }
  }
  /** Make room for a new voice. A crowd of the same sound, or of quiet ones, gives way. */
  private room(n: string, v: number, t: number) {
    this.voices = this.voices.filter((o) => o.end > t);
    const same = this.voices.filter((o) => o.n === n),
      drop = (o: Voice) => {
        o.g.gain.setTargetAtTime(0, t, 0.012);
        o.s.stop(t + 0.07);
        this.voices.splice(this.voices.indexOf(o), 1);
      };
    if (same.length >= 4) drop(same[0]);
    if (this.voices.length >= VOICES) {
      const q = this.voices.reduce((a, b) => (b.v < a.v || (b.v === a.v && b.t < a.t) ? b : a));
      if (q.v > v) return false;
      drop(q);
    }
    return true;
  }

  /** Follow the fight. Called every frame, acts ten times a second. */
  update() {
    const c = this.c;
    if (!c || c.state !== 'running' || c.currentTime - this.tick < 0.1) return;
    const t = (this.tick = c.currentTime),
      S = this.cur;
    if (this.weak && t - this.beat > 0.95) {
      this.beat = t;
      this.play('heartbeat', 0.9);
    }
    const open = this.muffled ? 700 : this.weak ? 1500 : 20000;
    if (open !== this.open) {
      this.open = open;
      this.tone.frequency.setTargetAtTime(open, t, 0.18);
    }
    if (!S) return;
    const k = clamp((this.intensity - 0.06) / 0.3, 0, 1),
      want: Record<Stem, number> = {
        calm: this.boss ? 0.45 : 1 - 0.3 * k,
        fight: this.boss ? 0.8 : k,
        boss: this.boss ? 1 : 0,
      };
    for (const n in S.stems) {
      const s = n as Stem;
      if (Math.abs(want[s] - S.level[s]!) < (want[s] === 0 || want[s] === 1 ? 0.001 : 0.04)) continue;
      const up = want[s] > S.level[s]!;
      S.level[s] = want[s];
      this.to(S.stems[s]!.g, want[s], s === 'boss' ? (up ? 0.3 : 0.6) : up ? 0.6 : 1.4);
    }
  }
}
