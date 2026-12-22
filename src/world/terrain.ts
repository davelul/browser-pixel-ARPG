import * as THREE from 'three';
import { WATER_Y } from '../engine/globals';
import { smooth, vnoise } from '../engine/util';

export const WORLD = 60;
/** Pulls the hand-placed landmarks in towards the middle of the clearing. */
export const LAYOUT = 0.86;
/** x, z, radius x, radius z, depth, rotation */
const BASINS: number[][] = [
  [-7.6, -5.6, 4.4, 2.7, 0.62, 0.7], [-3.2, 2.7, 1.55, 1.0, 0.16, 0.3], [3.9, -2.3, 1.7, 1.05, 0.17, -0.5],
  [1.3, 5.4, 1.35, 0.85, 0.15, 0.9], [6.4, 3.2, 1.2, 0.75, 0.14, 0.1], [-1.0, -6.4, 1.3, 0.8, 0.15, -0.3], [-6.7, 4.7, 1.2, 0.8, 0.14, 1.2],
];

export function heightAt(x: number, z: number) {
  const d = Math.hypot(x, z);
  let h = (vnoise(x * 0.35 + 9, z * 0.35 + 4) - 0.5) * 0.11 + (vnoise(x * 1.1, z * 1.1) - 0.5) * 0.035;
  h += smooth(8.8, 18, d) * (0.5 + vnoise(x * 0.18 + 3, z * 0.18) * 1.3);
  for (const [ux, uz, rx, rz, dep, a] of BASINS) {
    const bx = ux * LAYOUT, bz = uz * LAYOUT;
    const c = Math.cos(a), s = Math.sin(a), u = ((x - bx) * c + (z - bz) * s) / rx, v = (-(x - bx) * s + (z - bz) * c) / rz;
    const q = Math.sqrt(u * u + v * v) + (vnoise(x * 1.5 + bx, z * 1.5) - 0.5) * 0.4;
    if (q < 1.25) { const k = 1 - smooth(0.35, 1.2, q); h = h * (1 - k) + (WATER_Y - dep) * k; }
  }
  return h;
}
export const waterDepth = (x: number, z: number) => Math.max(0, WATER_Y - heightAt(x, z));

export function makeGround() {
  const n = 200, g = new THREE.PlaneGeometry(WORLD, WORLD, n, n).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
  g.computeVertexNormals(); return g;
}
export function makeHeightTex() {
  const n = 512, d = new Float32Array(n * n);
  const half = new Uint16Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; d[k] = heightAt(((i + 0.5) / n - 0.5) * WORLD, ((j + 0.5) / n - 0.5) * WORLD); half[k] = THREE.DataUtils.toHalfFloat(d[k]); }
  const t = new THREE.DataTexture(half, n, n, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
