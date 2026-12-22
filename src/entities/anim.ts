/**
 * Poses are flat channel sets. Angles are degrees, positive = to the knight's right.
 * Blade direction uses unwrapped yaw/pitch so swings can travel any way round.
 */
export const CH = ['hx', 'hy', 'hz', 'tp', 'ty', 'tr', 'head', 'ha', 'hr', 'hh', 'sa', 'sp', 'la', 'lr', 'lh', 'grip', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz', 'spin', 'roll'] as const;
export type Ch = (typeof CH)[number];
export type Pose = Record<Ch, number>;
export type Key = { t: number; e?: 'in' | 'out' | 'io' | 'lin' } & Partial<Pose>;

export const IDLE: Pose = { hx: 0, hy: 0.86, hz: 0, tp: 7, ty: 22, tr: 0, head: -14, ha: 48, hr: 0.42, hh: 1.02, sa: 28, sp: 38, la: -46, lr: 0.36, lh: 1.02, grip: 0, lx: -0.19, ly: 0, lz: 0.17, rx: 0.21, ry: 0, rz: -0.17, spin: 0, roll: 0 };

export interface Clip { keys: Key[]; dur: number }
const clip = (dur: number, keys: Key[]): Clip => ({ dur, keys });

const ease = { lin: (t: number) => t, in: (t: number) => t * t * t, out: (t: number) => 1 - (1 - t) ** 3, io: (t: number) => t * t * (3 - 2 * t) };

/** Channel-wise sampling. A key only affects the channels it names. */
export function sample(c: Clip, t: number, out: Partial<Pose>) {
  for (const ch of CH) {
    let a: Key | null = null, b: Key | null = null;
    for (const k of c.keys) { if (k[ch] === undefined) continue; if (k.t <= t) a = k; else { b = k; break; } }
    if (a && b) { const u = (t - a.t) / (b.t - a.t); out[ch] = a[ch]! + (b[ch]! - a[ch]!) * ease[b.e ?? 'io'](u); }
    else if (a) out[ch] = a[ch]!; else if (b) out[ch] = b[ch]!;
  }
  return out;
}

export const CLIPS = {
  /** Wide forehand, right to left */
  slashR: clip(0.46, [
    { t: 0, ty: 30, ha: 80, sa: 110, sp: 30, hr: 0.45, hh: 1.15, hy: 0.84 },
    { t: 0.10, ty: 58, tp: 4, tr: 6, head: -40, ha: 128, hr: 0.5, hh: 1.32, sa: 205, sp: 22, hy: 0.8, la: -30, lr: 0.46, lh: 1.15, lz: 0.22, rz: -0.26 },
    { t: 0.19, e: 'in', ty: -40, tp: 16, tr: -5, head: 20, ha: -30, hr: 0.6, hh: 1.02, sa: -70, sp: -6, hy: 0.78, hz: 0.1, la: -95, lr: 0.42, lh: 1.0, lz: 0.42, rz: -0.36 },
    { t: 0.30, e: 'out', ty: -58, tp: 13, ha: -76, hr: 0.5, hh: 1.0, sa: -165, sp: 4, la: -118 },
    { t: 0.46, ty: -46, ha: -72, sa: -158, sp: 14, hy: 0.82, hz: 0.05 }]),
  /** Rising backhand, left to right */
  slashL: clip(0.44, [
    { t: 0, ty: -48, ha: -72, hr: 0.48, hh: 0.96, sa: -165, sp: 4, hy: 0.8 },
    { t: 0.08, ty: -62, tp: 18, head: 34, ha: -84, hr: 0.46, hh: 0.88, sa: -208, sp: -10, hy: 0.76, la: -60, lr: 0.3, lh: 0.95, rz: 0.1, lz: -0.1 },
    { t: 0.17, e: 'in', ty: 30, tp: 4, tr: 7, head: -18, ha: 42, hr: 0.62, hh: 1.28, sa: 60, sp: 20, hy: 0.84, hz: 0.1, la: -110, lr: 0.5, lh: 1.1, rz: 0.36, lz: -0.32 },
    { t: 0.28, e: 'out', ty: 60, ha: 104, hr: 0.54, hh: 1.44, sa: 168, sp: 34, la: -130, lr: 0.52 },
    { t: 0.44, ty: 48, ha: 96, hh: 1.36, sa: 150, sp: 34, hy: 0.85, hz: 0.04 }]),
  /** Two-handed overhead cleave */
  chop: clip(0.58, [
    { t: 0, ty: 20, ha: 60, sa: 60, sp: 60, grip: 0 },
    { t: 0.15, ty: 8, tp: -16, head: 0, ha: 14, hr: 0.16, hh: 1.86, sa: 6, sp: 148, hy: 0.93, hz: -0.06, grip: 1, lz: 0.3, ly: 0.16, rz: -0.22 },
    { t: 0.25, e: 'in', ty: -4, tp: 42, head: -6, ha: 2, hr: 0.64, hh: 0.80, sa: 0, sp: -24, hy: 0.68, hz: 0.18, grip: 1, lz: 0.52, ly: 0, rz: -0.4 },
    { t: 0.40, tp: 44, hh: 0.76, sp: -28, hy: 0.67, grip: 1 },
    { t: 0.58, tp: 20, ha: 30, hh: 0.95, sa: 14, sp: 12, hy: 0.8, hz: 0.06, grip: 0 }]),
  /** Lunge thrust */
  thrust: clip(0.44, [
    { t: 0, ty: 30, ha: 90, sa: 30, sp: 14, hh: 1.1, hr: 0.4 },
    { t: 0.12, ty: 62, tp: 2, head: -50, ha: 118, hr: 0.44, hh: 1.18, sa: 2, sp: 0, hy: 0.78, hz: -0.14, la: 0, lr: 0.5, lh: 1.2, lz: 0.16, rz: -0.36 },
    { t: 0.19, e: 'in', ty: -34, tp: 24, head: 20, ha: 4, hr: 0.78, hh: 1.12, sa: 0, sp: -2, hy: 0.72, hz: 0.24, la: -140, lr: 0.5, lh: 1.05, lz: 0.62, rz: -0.52 },
    { t: 0.30, ha: 4, hr: 0.76, sp: -2, ty: -30, tp: 24, hz: 0.24, lz: 0.62 },
    { t: 0.44, ty: 5, tp: 10, ha: 36, hr: 0.45, sa: 20, sp: 20, hy: 0.83, hz: 0.04 }]),
  /** Full-turn finisher */
  spin: clip(0.66, [
    { t: 0, ty: 40, ha: 90, sa: 110, sp: 6, hr: 0.5, hh: 1.1, spin: 0 },
    { t: 0.13, ty: 64, tp: 12, head: -46, ha: 128, hr: 0.5, hh: 1.02, sa: 185, sp: 4, hy: 0.7, spin: 40, la: 20, lr: 0.4, lz: 0.2, rz: -0.24 },
    { t: 0.36, e: 'io', ty: 10, tp: 14, head: 0, ha: 70, hr: 0.66, hh: 1.06, sa: 88, sp: -2, hy: 0.80, spin: -300, la: -110, lr: 0.52, ly: 0.2, ry: 0.06 },
    { t: 0.50, e: 'out', ty: -34, tp: 18, ha: -40, hr: 0.6, hh: 0.96, sa: -70, sp: -8, hy: 0.74, spin: -360, ly: 0, ry: 0, lz: 0.42, rz: -0.34 },
    { t: 0.66, ty: -20, ha: -50, sa: -90, sp: 5, hy: 0.82, spin: -360 }]),
  /** Big diagonal cast for the crescent wave */
  wave: clip(0.62, [
    { t: 0, ty: 30, ha: 80, sa: 110, sp: 20 },
    { t: 0.20, ty: 72, tp: -4, tr: 10, head: -56, ha: 136, hr: 0.5, hh: 1.5, sa: 225, sp: 36, hy: 0.76, hz: -0.1, grip: 1, lz: 0.26, rz: -0.36 },
    { t: 0.30, e: 'in', ty: -46, tp: 24, tr: -8, head: 26, ha: -40, hr: 0.64, hh: 0.9, sa: -90, sp: -14, hy: 0.72, hz: 0.16, grip: 0, la: -120, lr: 0.5, lz: 0.5, rz: -0.44 },
    { t: 0.44, e: 'out', ty: -62, ha: -78, hh: 0.86, sa: -178, sp: 0 }, { t: 0.62, ty: -30, ha: -50, sa: -120, sp: 16, hy: 0.82, hz: 0 }]),
  /** Leap: the first half is airborne, the strike lands at 0.52 */
  leap: clip(0.95, [
    { t: 0, hy: 0.62, tp: 30, ha: 40, sa: 40, sp: 20, hr: 0.4, hh: 0.9 },
    { t: 0.14, e: 'out', hy: 0.9, tp: -6, ty: 10, ha: 14, hr: 0.2, hh: 1.8, sa: 6, sp: 120, grip: 1, ly: 0.32, lz: 0.2, ry: 0.12, rz: -0.36 },
    { t: 0.40, tp: -18, hh: 1.94, sp: 158, hr: 0.16, sa: 2, grip: 1, ly: 0.42, ry: 0.36, rz: -0.44 },
    { t: 0.52, e: 'in', hy: 0.52, hz: 0.12, tp: 50, ty: 0, head: -10, ha: 0, hr: 0.58, hh: 0.62, sa: 0, sp: -52, grip: 1, ly: 0, ry: 0, lz: 0.5, rz: -0.42 },
    { t: 0.74, hy: 0.54, tp: 48, hh: 0.62, sp: -52, grip: 1 }, { t: 0.95, hy: 0.82, tp: 12, ha: 40, hr: 0.42, hh: 1.0, sa: 20, sp: 30, grip: 0, hz: 0 }]),
  dash: clip(0.3, [{ t: 0, tp: 26, hy: 0.7 }, { t: 0.06, e: 'out', tp: 44, ty: 24, head: -10, hy: 0.62, ha: 138, hr: 0.5, hh: 0.86, sa: 176, sp: -4, la: 30, lr: 0.4, lh: 1.1, lz: 0.46, rz: -0.6, ry: 0.16 }, { t: 0.24, tp: 40, hy: 0.66, sa: 172 }, { t: 0.3, tp: 18, hy: 0.8, ha: 90, sa: 120 }]),
  whirl: clip(1, [{ t: 0, ty: 20, tp: 14, head: -10, ha: 78, hr: 0.68, hh: 1.04, sa: 86, sp: -3, hy: 0.76, la: -96, lr: 0.56, lh: 1.12, lx: -0.24, lz: 0.12, rx: 0.24, rz: -0.12 }]),
  die: clip(1.5, [{ t: 0, hy: 0.86, tp: -10 }, { t: 0.35, hy: 0.46, tp: 26, ha: 40, hh: 0.5, hr: 0.4, sa: 60, sp: -10, rz: -0.5, lz: 0.15, head: 0 }, { t: 0.8, hy: 0.44, tp: 40, roll: 6, hh: 0.4 }, { t: 1.2, e: 'in', hy: 0.2, tp: 82, roll: 14, hh: 0.12, hr: 0.6, sp: 0, la: -40, lh: 0.12, lr: 0.6 }]),
} satisfies Record<string, Clip>;
export type ClipName = keyof typeof CLIPS;
