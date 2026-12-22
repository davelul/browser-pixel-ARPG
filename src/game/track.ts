import { angDiff, clamp } from '../engine/util';

/**
 * Playback clock for one remote machine. Packets carry the sender's own time, so uneven delivery does not turn into
 * uneven movement. Playback runs a little behind, only as far as the connection needs right now.
 */
export class Timeline {
  /** Sender time being shown on this frame, in seconds. */
  t = 0;
  /** How far behind the newest possible data playback runs. */
  delay = 0.1;
  private base = 0;
  private late = 0;
  private on = false;
  constructor(private step = 1 / 30) {}
  /** A packet stamped `at` arrived at local time `now`. */
  heard(at: number, now: number) {
    const lag = now - at;
    // A very different offset means another sender clock, or a phone that slept.
    if (!this.on || Math.abs(lag - this.base) > 2) {
      this.base = lag;
      this.late = 0.02;
      this.delay = this.step + 0.04;
      this.t = at - this.delay;
      this.on = true;
      return;
    }
    // The fastest packet is the true distance. It creeps up slowly, in case the route or a clock changes.
    this.base = lag < this.base ? lag : this.base + (lag - this.base) * 0.002;
    const over = lag - this.base;
    this.late = over > this.late ? this.late + (over - this.late) * 0.5 : this.late + (over - this.late) * 0.01;
    this.delay = clamp(this.step * 1.5 + this.late + 0.01, 0.05, 0.35);
  }
  /** Once per frame. Catches up or waits by changing speed slightly, never by jumping. */
  advance(dt: number, now: number) {
    if (!this.on) return;
    const goal = now - this.base - this.delay,
      off = goal - this.t - dt;
    if (Math.abs(off) > 0.5) this.t = goal;
    else this.t += dt * (1 + clamp(off * 3, -0.12, 0.12));
  }
}

export interface Spot {
  t: number;
  x: number;
  y: number;
  z: number;
  f: number;
}
/** Recent positions of one thing, read back at any moment. */
export class Track {
  private s: Spot[] = [];
  private out: Spot = { t: 0, x: 0, y: 0, z: 0, f: 0 };
  private ex = 0;
  private ez = 0;
  /** Speed on the last frame. */
  private vx = 0;
  private vz = 0;
  private starved = false;
  clear() {
    this.s.length = 0;
    this.ex = this.ez = this.vx = this.vz = 0;
    this.starved = false;
  }
  /** False when the packet is older than what is already known. */
  push(p: Spot) {
    const n = this.s[this.s.length - 1];
    if (n && p.t <= n.t) return false;
    this.s.push(p);
    if (this.s.length > 24) this.s.shift();
    return true;
  }
  /** Position at sender time `t`. A gap in the data is bridged by carrying on for a moment, then eased back. */
  at(t: number, dt: number): Spot | null {
    const s = this.s,
      o = this.out;
    if (!s.length) return null;
    while (s.length > 2 && s[1].t <= t) s.shift();
    const a = s[0],
      b = s[1] ?? a,
      span = b.t - a.t,
      px = o.x,
      pz = o.z,
      was = this.starved,
      k = span > 0 ? Math.max(0, (t - a.t) / span) : 1,
      ahead = Math.min(t - b.t, 0.12),
      far = Math.hypot(b.x - a.x, b.z - a.z) > 4;
    this.starved = t > b.t;
    // Teleports are shown as teleports.
    const q = far ? (k < 1 ? 0 : 1) : k > 1 ? (b.y > 0 || a.y > 0 || span > 0.2 ? 1 : 1 + ahead / span) : k;
    o.t = t;
    o.x = a.x + (b.x - a.x) * q;
    o.z = a.z + (b.z - a.z) * q;
    o.y = a.y + (b.y - a.y) * Math.min(q, 1);
    o.f = a.f + angDiff(b.f, a.f) * Math.min(q, 1);
    if (was && !this.starved && !far) {
      // Where the guess would have been by now, compared with what really happened
      this.ex = px + this.vx * dt - o.x;
      this.ez = pz + this.vz * dt - o.z;
      if (Math.hypot(this.ex, this.ez) > 3) this.ex = this.ez = 0;
    }
    const e = Math.exp(-12 * dt);
    this.ex *= e;
    this.ez *= e;
    o.x += this.ex;
    o.z += this.ez;
    if (dt > 0) {
      this.vx = far ? 0 : (o.x - px) / dt;
      this.vz = far ? 0 : (o.z - pz) / dt;
    }
    return o;
  }
}
