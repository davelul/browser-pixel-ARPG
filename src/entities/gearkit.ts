import * as THREE from 'three';
import { part, PAT, roughen, type PartOpts } from '../engine/util';
import type { Cls, Look } from './gear';
import { cone, paint, tor } from './heroform';

/** Colours, materials and small shapes that all gear is put together from. */
export type G = THREE.BufferGeometry;
export const ringY = (r: number, t: number, y: number, n = 16) => tor(r, t, n).rotateX(1.571).translate(0, y, 0);
export const oct = (r: number, sy = 1.2) => new THREE.OctahedronGeometry(r, 0).scale(0.8, sy, 0.8);
export const M: PartOpts = { metal: 1 },
  C: PartOpts = { pat: PAT.CLOTH },
  H: PartOpts = { pat: PAT.HIDE },
  P: PartOpts = { pat: PAT.PLANK },
  B: PartOpts = { pat: PAT.BONE },
  GC: PartOpts = { pat: PAT.CLOTH, metal: 0.4 };
export const dark = (c: string, k = 0.6) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
export const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
export const LE = '#5a3823',
  BONE = '#d8ccae',
  FUR = '#b4a894';
export const SKIN: Record<Cls, string> = {
  knight: '#dc9f78',
  mage: '#ecc4a6',
  rogue: '#c98d66',
  archer: '#e6b48e',
};
export const flesh = new WeakSet<G>();
/** A piece of bare body. */
export const body = (g: G, col: string) => {
  const q = g.attributes.aCol ? paint(g, col) : part(g, col);
  flesh.add(q);
  return q;
};
/** Glowing gem that every rarity above common gets. */
export const gem = (g: G, L: Look, e = 1.5) => part(g, L.rar ? deepen(L.glow) : dark(L.trim), L.rar ? { emis: e * 0.62 } : M);
/** Fuller colour, so that a small light reads as a stone and not as a white speck. */
const deepen = (c: string) => {
  const q = new THREE.Color(c),
    h = { h: 0, s: 0, l: 0 };
  q.getHSL(h);
  return '#' + q.setHSL(h.h, Math.min(1, h.s * 1.15), Math.min(0.52, h.l)).getHexString();
};
/** Glow from the family itself: rune thread, embers, starlight. */
export const lit = (g: G, L: Look, e = 1.3) => part(g, L.ember ?? L.glow, { emis: e });
export const spikes = (n: number, r: number, h: number, w: number, y: number, col: string, o = M, tilt = 0.25) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 6.283;
    return part(cone(w, h, 4).rotateZ(-tilt).translate(r, y, 0).rotateY(a), col, o);
  });
export const fur = (r: number, t: number, y: number, col = FUR, seed = 2) =>
  part(roughen(tor(r, t, 16).rotateX(1.571), 0.5, 11, seed).translate(0, y, 0), col, H);
