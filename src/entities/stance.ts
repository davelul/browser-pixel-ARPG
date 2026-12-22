import { IDLE, IDLE_M, type Pose } from './anim';
import type { Cls, Look, WeaponKind } from './gear';

/** How a hero stands and runs with each kind of weapon, and where the hands go on it. */
export interface Stance {
  idle: Pose;
  /** Reached at full speed. Channels left out keep the shared run. */
  run: Partial<Pose>;
  /** Added in time with the steps. */
  swing: Partial<Pose>;
  /** The second hand on the shaft, measured along the weapon from the first. */
  second: number;
  /** From the grip to the point, for trails and shots. */
  len: number;
}
const st = (idle: Partial<Pose>, run: Partial<Pose>, swing: Partial<Pose>, second: number, len: number, base = IDLE): Stance => ({
  idle: { ...base, ...idle },
  run,
  swing,
  second,
  len,
});
/** Heavy heads rest on the shoulder: nobody carries ten kilos at arm's length. */
const shouldered = (second: number, len: number) =>
  st(
    { ty: 14, head: -8, ha: 46, hr: 0.38, hh: 1.1, sa: 158, sp: 50, la: -74, lr: 0.3, lh: 0.92 },
    { ha: 44, hr: 0.4, hh: 1.12, sa: 158, sp: 46 },
    { ha: -4, hh: 0.02, sp: 3 },
    second,
    len,
  );
const pair = (len: number) =>
  st(
    {
      hy: 0.77,
      tp: 17,
      ty: 28,
      head: -16,
      ha: 44,
      hr: 0.42,
      hh: 0.98,
      sa: 6,
      sp: 22,
      la: -52,
      lr: 0.36,
      lh: 1.04,
      oa: 24,
      op: -6,
      lx: -0.19,
      lz: 0.25,
      rx: 0.21,
      rz: -0.25,
    },
    { hy: 0.79, tp: 25, ha: 142, hr: 0.46, hh: 0.94, sa: 160, sp: -14, la: -142, lr: 0.46, lh: 0.94, oa: -160, op: -14 },
    { ha: -9, la: -9, tp: 0 },
    0,
    len,
  );
export const STANCES: Record<WeaponKind, Stance> = {
  /** Point low, arm long, wrist straight: a sword that has weight. */
  sword: st(
    { ty: 24, tp: 6, ha: 70, hr: 0.42, hh: 0.84, sa: 30, sp: -26, la: -58, lr: 0.36, lh: 0.94 },
    { ha: 140, hr: 0.44, hh: 0.86, sa: 156, sp: -12 },
    { ha: -12, hh: 0.02, sp: 3 },
    -0.13,
    1.24,
  ),
  axe: shouldered(-0.26, 1.24),
  hammer: shouldered(-0.28, 1.24),
  staff: st({}, { ha: 78, hr: 0.42, hh: 0.96, sa: 20, sp: 34 }, { ha: -12, sp: 5 }, -0.24, 0.78, IDLE_M),
  scythe: st({}, { ha: 78, hr: 0.42, hh: 0.98, sa: 160, sp: 34 }, { ha: -10, sp: 4 }, -0.3, 0.9, IDLE_M),
  dagger: pair(0.52),
  claw: pair(0.42),
  /** Arrow on the string, bow low and slanted. */
  bow: st(
    {
      hy: 0.87,
      tp: 5,
      ty: 34,
      head: -20,
      la: -14,
      lr: 0.46,
      lh: 0.98,
      oa: 70,
      op: 52,
      grip: 1,
      dr: 0.12,
      nk: 1,
      ha: 30,
      hr: 0.3,
      hh: 1.0,
      lx: -0.13,
      lz: 0.18,
      rx: 0.17,
      rz: -0.16,
    },
    { tp: 15, la: -66, lr: 0.42, lh: 0.92, oa: -6, op: 16, grip: 0, dr: 0, nk: 0, ha: 66, hr: 0.38, hh: 1.0 },
    { ha: -40, hh: -0.1, la: 8, op: 4 },
    0,
    0.62,
  ),
  crossbow: st(
    {
      hy: 0.86,
      tp: 7,
      ty: 22,
      head: -14,
      ha: 42,
      hr: 0.34,
      hh: 0.98,
      sa: -22,
      sp: -22,
      grip: 1,
      nk: 1,
      lx: -0.15,
      lz: 0.18,
      rx: 0.18,
      rz: -0.16,
    },
    { tp: 16, ha: 48, hr: 0.33, hh: 1.0, sa: -46, sp: 24, grip: 1, nk: 1 },
    { ha: -6, hh: 0.02, sp: 4 },
    0.3,
    0.6,
  ),
};
const FIRST: Record<Cls, WeaponKind> = { knight: 'sword', mage: 'staff', rogue: 'dagger', archer: 'bow' };
/** Unique weapons and bare beginnings are built in the hero's own first kind. */
export const kindOf = (cls: Cls, L: Look): WeaponKind => (L.v < 0 || L.uniq ? FIRST[cls] : (L.k ?? FIRST[cls]));

export interface Build {
  /** Half the width of the shoulders. */
  w: number;
  /** Width and depth of the trunk against the knight's. Armor is built for the knight and follows. */
  trunk: [number, number, number];
  limb: number;
  shoulder: number;
  foot: number;
  hipW: number;
  stride: number;
  size: number;
}
export const BUILD: Record<Cls, Build> = {
  knight: { w: 0.275, trunk: [1, 1, 1], limb: 1, shoulder: 1, foot: 1, hipW: 0.105, stride: 1, size: 1 },
  mage: { w: 0.235, trunk: [1, 1, 1], limb: 1, shoulder: 1, foot: 1, hipW: 0.105, stride: 0.8, size: 1 },
  rogue: { w: 0.238, trunk: [0.86, 1, 0.86], limb: 0.84, shoulder: 0.86, foot: 0.92, hipW: 0.094, stride: 1.06, size: 0.97 },
  archer: { w: 0.248, trunk: [0.9, 1, 0.88], limb: 0.88, shoulder: 0.88, foot: 0.94, hipW: 0.098, stride: 1.02, size: 1.0 },
};
