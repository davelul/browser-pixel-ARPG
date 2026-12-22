import * as THREE from 'three';
import type { Bone, Rig } from '../../engine/rig';
import { clamp, part, type PartOpts } from '../../engine/util';
import { C, gait, LR, S, TAU, tor, tube, type G, type Model, type Motion } from './base';

/** Shared bones and movement for everything on two legs, plus a few shapes the newer monsters have in common. */

type P4 = [number, number, number, number];
export const T = (pts: P4[], col: string, o: PartOpts = {}, n = 7, seg?: number): G => part(tube(pts, n, seg), col, o);
/** A straight or bent spike from a point, along a direction. */
export const spike = (
  p: [number, number, number],
  d: [number, number, number],
  r: number,
  col: string,
  o: PartOpts = {},
  bend = 0,
  n = 6,
): G =>
  T(
    [
      [p[0], p[1], p[2], r],
      [p[0] + d[0] * 0.55, p[1] + d[1] * 0.55 + bend, p[2] + d[2] * 0.55, r * 0.62],
      [p[0] + d[0], p[1] + d[1], p[2] + d[2], r * 0.04],
    ],
    col,
    o,
    n,
  );
export const hoop = (r: number, t: number, y: number, col: string, o: PartOpts = {}, sz = 1, n = 22): G =>
  part(tor(r, t, n).rotateX(1.571).scale(1, 1, sz).translate(0, y, 0), col, o);

export interface Build {
  /** Height of the hips, shoulders (out, up), length of upper arm, thigh. */
  hip: number;
  sh: [number, number, number];
  arm: number;
  leg: number;
  legX: number;
  neck: [number, number, number];
  body: G[];
  torso: G[];
  head: G[];
  /** Made once for each side: 1 left, -1 right. */
  upper: (s: number) => G[];
  fore: (s: number) => G[];
  thigh: (s: number) => G[];
  shin: (s: number) => G[];
  more?: Bone[];
  waist?: number;
}
export const biped = (o: Build): Bone[] => [
  ['body', null, 0, o.hip, 0, o.body],
  ['torso', 'body', 0, o.waist ?? 0.06, 0, o.torso],
  ['head', 'torso', ...o.neck, o.head],
  ...LR.flatMap(([k, s]): Bone[] => [
    ['arm' + k, 'torso', s * o.sh[0], o.sh[1], o.sh[2], o.upper(s)],
    ['fore' + k, 'arm' + k, 0, -o.arm, 0, o.fore(s)],
    ['leg' + k, 'body', s * o.legX, -0.04, 0, o.thigh(s)],
    ['shin' + k, 'leg' + k, 0, -o.leg, 0, o.shin(s)],
  ]),
  ...(o.more ?? []),
];

export interface Stance {
  /** Length of stride and how much the hips bob. */
  stride?: number;
  bob?: number;
  /** 1 for a man, 2 for a giant. Heavy bodies move less and lean more. */
  mass?: number;
  /** Bent forward at rest. */
  hunch?: number;
  /** Resting angles of the arms: [shoulder forward, out, elbow]. */
  right?: [number, number, number];
  left?: [number, number, number];
  /** Both hands on the weapon. */
  two?: boolean;
  float?: boolean;
}
/** Stands in for the legs of those who float. */
const NONE = new THREE.Object3D();
const ease = (x: number) => 1 - (1 - clamp(x, 0, 1)) ** 3;
/** The fighting language of the bipeds. Every attack has a coil, a blow and a follow-through. */
export function fighter(b: Rig['b'], m: Motion, o: Stance = {}) {
  const M = o.mass ?? 1,
    p = S(m.walk * TAU),
    h = (m.hurt ?? 0) / M,
    w = m.wind,
    x = m.hit,
    q = S(m.t * (2.1 / M) + m.seed),
    slow = S(m.t * 0.7 + m.seed * 2),
    R = o.right ?? [-0.3, -0.22, -0.5],
    L = o.left ?? [-0.25, 0.22, -0.5],
    is = (n: string) => (m.an === n ? 1 : 0),
    st = is('stun');
  if (!o.float) gait(b, m, o.stride ?? 0.8, (o.bob ?? 0.07) * M ** 0.5);
  const { body, torso, head, armR, armL, foreR, foreL, legL = NONE, legR = NONE } = b,
    a = o.two ? 1 : 0;
  // Breathing, weight that shifts from foot to foot, a head that looks around
  torso.rotation.x = (o.hunch ?? 0.1) + q * 0.022 - h * 0.45 + 0.1 * m.mv;
  torso.rotation.y = -p * 0.2 * m.mv;
  torso.rotation.z = -p * 0.05 * m.mv + h * 0.12 + slow * 0.02;
  torso.scale.set(1 + q * 0.012, 1 + q * 0.006, 1 + q * 0.02);
  body.position.x += slow * 0.02 * M * (1 - m.mv);
  head.rotation.x = -(o.hunch ?? 0.1) * 0.8 + h * 0.4 - q * 0.02;
  head.rotation.y = p * 0.14 * m.mv + slow * 0.22 * (1 - m.mv) * (1 - w);
  head.rotation.z = S(m.t * 1.1 + m.seed) * 0.05 + h * 0.25;
  armR.rotation.set(R[0] + p * 0.4 * m.mv + q * 0.03, 0, R[1] - q * 0.02 - h * 0.3);
  armL.rotation.set(L[0] - p * 0.4 * m.mv + q * 0.03, 0, L[1] + q * 0.02 + h * 0.3);
  foreR.rotation.set(R[2] - 0.12 * m.mv, 0, 0);
  foreL.rotation.set(L[2] - 0.12 * m.mv, 0, 0);
  if (m.an === 'atk' || m.an === 'sweep') {
    // A swing across the body, there and back
    const s = m.an === 'atk' ? 1 : -1;
    body.rotation.y += s * (-w * 0.5 + x * 0.6);
    torso.rotation.y += s * (-w * 0.75 + x * 0.95);
    torso.rotation.x += -w * 0.12 + x * 0.3;
    head.rotation.y += s * (w * 0.9 - x * 0.8);
    armR.rotation.x += -w * 1.1 - x * 1.0;
    armR.rotation.z += s > 0 ? -w * 1.25 + x * 0.95 : w * 0.9 - x * 1.1;
    foreR.rotation.x += s > 0 ? -w * 0.5 + x * 0.4 : -w * 0.9 + x * 0.45;
    armL.rotation.x += a ? -w * 1.0 - x * 1.0 : w * 0.3 + x * 0.5;
    armL.rotation.z += a ? w * 0.2 - x * 0.7 : w * 0.3 + x * 0.35;
    body.position.z += x * 0.12 * M;
    body.position.y -= (w * 0.05 + x * 0.07) * M;
    legL.rotation.x -= x * 0.4 - w * 0.15;
    legR.rotation.x += x * 0.35 - w * 0.2;
  } else if (m.an === 'slam') {
    // Up on the toes, then everything comes down
    body.position.y += (w * 0.05 - x * 0.2) * M;
    torso.rotation.x += -w * 0.42 + x * 0.78;
    head.rotation.x += w * 0.3 - x * 0.45;
    armR.rotation.x += -w * 2.35 - x * 0.75;
    armR.rotation.z += w * 0.15 + x * 0.15;
    foreR.rotation.x += -w * 0.55 + x * 0.4;
    armL.rotation.x += -w * 2.35 - x * 0.75;
    armL.rotation.z -= w * 0.15 + x * 0.15;
    foreL.rotation.x += -w * 0.55 + x * 0.4;
    legL.rotation.x -= x * 0.6;
    legR.rotation.x += x * 0.3 - w * 0.2;
  } else if (m.an === 'thrust') {
    body.position.z += (-w * 0.12 + x * 0.34) * M;
    body.position.y -= (w * 0.08 + x * 0.12) * M;
    body.rotation.y += -w * 0.5 + x * 0.35;
    torso.rotation.y += -w * 0.5 + x * 0.5;
    torso.rotation.x += x * 0.35;
    head.rotation.y += w * 0.9 - x * 0.7;
    armR.rotation.x += w * 0.75 - x * 1.2;
    armR.rotation.z += -w * 0.25 + x * 0.2;
    foreR.rotation.x += -w * 1.2 + x * 0.45;
    armL.rotation.x += a ? w * 0.4 - x * 1.1 : -w * 0.9 + x * 0.6;
    legL.rotation.x -= x * 0.85 + w * 0.2;
    legR.rotation.x += x * 0.6;
  } else if (m.an === 'cast') {
    const v = Math.max(w, x * 0.7);
    torso.rotation.x += -w * 0.25 + x * 0.35;
    head.rotation.x += -w * 0.15;
    armR.rotation.x += -w * 1.9 - x * 1.2;
    armR.rotation.z -= v * 0.35 - x * 0.3;
    armL.rotation.x += -w * 1.9 - x * 1.2;
    armL.rotation.z += v * 0.35 - x * 0.3;
    foreR.rotation.x += -w * 0.6 + x * 0.5;
    foreL.rotation.x += -w * 0.6 + x * 0.5;
    if (w > 0.4) torso.rotation.z += S(m.t * 43) * 0.012 * w;
  } else if (m.an === 'spin') {
    const k = ease((m.at - m.wd + 0.1) / 0.45);
    body.rotation.y += -w * 1.1 + (k < 1 ? k * TAU : 0);
    armR.rotation.z -= w * 0.6 + (1 - k) * k * 5;
    armL.rotation.z += w * 0.6 + (1 - k) * k * 5;
    armR.rotation.x -= w * 0.5;
    body.position.y -= w * 0.14 * M;
    torso.rotation.x += w * 0.25;
  } else if (m.an === 'roar') {
    const v = Math.max(w, ease(1 - (m.at - m.wd) * 1.4) * (m.at > m.wd ? 1 : 0));
    torso.rotation.x -= v * 0.45;
    head.rotation.x -= v * 0.45;
    head.rotation.z += S(m.t * 34) * 0.05 * x;
    armR.rotation.z -= v * 0.95;
    armL.rotation.z += v * 0.95;
    armR.rotation.x -= v * 0.3;
    armL.rotation.x -= v * 0.3;
    foreR.rotation.x -= v * 0.6;
    foreL.rotation.x -= v * 0.6;
    body.position.y -= v * 0.08 * M;
  } else if (m.an === 'charge') {
    const k = m.at < m.wd ? w : ease(1 - (m.at - m.wd - 0.6) * 3);
    torso.rotation.x += k * 0.75;
    head.rotation.x -= k * 0.8;
    armR.rotation.x += k * 0.5;
    armL.rotation.x += k * 0.5;
    armR.rotation.z -= k * 0.5;
    armL.rotation.z += k * 0.5;
    body.position.y -= k * 0.16 * M;
    // Scrapes the ground before it goes
    if (m.at < m.wd) legR.rotation.x += w * (0.5 + 0.4 * S(m.at * 17));
  } else if (m.an === 'toll') {
    armR.rotation.x -= w * 2.6 + x * 0.4;
    armL.rotation.x -= w * 2.6 + x * 0.4;
    armR.rotation.z -= w * 0.3;
    armL.rotation.z += w * 0.3;
    torso.rotation.x -= w * 0.35 - x * 0.7;
    head.rotation.x -= w * 0.4;
  } else if (st) {
    const k = Math.min(1, m.at * 4);
    body.position.y -= k * 0.22 * M;
    torso.rotation.x += k * 0.5;
    torso.rotation.z += S(m.t * 2.4) * 0.07 * k;
    head.rotation.x += k * 0.4;
    head.rotation.z += S(m.t * 2.4 - 0.7) * 0.18 * k;
    armR.rotation.x -= k * 0.35;
    armL.rotation.x -= k * 0.35;
    legL.rotation.x -= k * 0.5;
    legR.rotation.x -= k * 0.35;
  }
}
/** Splinters, runes and embers that circle the body. Bones r0, r1 and so on. */
export const orbit = (b: Rig['b'], m: Motion, n: number, r: number, y: number, v = 1, wide = 0) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + m.t * v,
      o = b['r' + i];
    o.position.set(S(a) * (r + m.wind * wide), y + S(m.t * 2 + i * 1.7) * 0.07, C(a) * (r + m.wind * wide));
    o.rotation.set(0.2, a, m.wind * 0.8);
  }
};
export type { Model };
