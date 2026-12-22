import * as THREE from 'three';
import { WATER_Y, WORLD } from '../engine/globals';
import { lerp, smooth, vnoise } from '../engine/util';

/** x, z, radius x, radius z, depth, rotation */
export type Basin = [number, number, number, number, number, number];
export interface TerrainDef {
  seed: number;
  arena: number;
  basins: Basin[];
  rough: number;
  rise: number;
  flat?: number;
  /** Beyond this z the land falls away, so a low camera sees sky and not a wall of ground. */
  drop?: number;
  /** Width of the water surface, when the default would show behind the scenery. */
  sheet?: number;
}

const N = 512,
  CELL = WORLD / N;
const grid = new Float32Array(N * N);
let cur: TerrainDef = { seed: 0, arena: 15, basins: [], rough: 1, rise: 1.3 };

function raw(x: number, z: number) {
  const { seed: s, arena: R, rough, rise } = cur,
    d = Math.hypot(x, z);
  let h = ((vnoise(x * 0.35 + 9 + s, z * 0.35 + 4) - 0.5) * 0.13 + (vnoise(x * 1.1 + s, z * 1.1) - 0.5) * 0.04) * rough;
  h += smooth(R + 0.4, R + 11, d) * (0.4 * rise + vnoise(x * 0.18 + 3 + s, z * 0.18) * rise);
  for (const [bx, bz, rx, rz, dep, a] of cur.basins) {
    const c = Math.cos(a),
      k = Math.sin(a),
      u = ((x - bx) * c + (z - bz) * k) / rx,
      v = (-(x - bx) * k + (z - bz) * c) / rz;
    const q = Math.sqrt(u * u + v * v) + (vnoise(x * 1.5 + bx, z * 1.5) - 0.5) * 0.4;
    if (q < 1.25) {
      const f = 1 - smooth(0.35, 1.2, q);
      h = h * (1 - f) + (WATER_Y - dep) * f;
    }
  }
  if (cur.drop !== undefined) h -= Math.max(0, cur.drop - z) * 0.9;
  return h;
}
/** Bake the terrain once per map; heightAt then costs four array reads. */
export function setTerrain(def: TerrainDef) {
  cur = def;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) grid[j * N + i] = raw((i + 0.5) * CELL - WORLD / 2, (j + 0.5) * CELL - WORLD / 2);
}
export function heightAt(x: number, z: number) {
  let u = (x + WORLD / 2) / CELL - 0.5,
    v = (z + WORLD / 2) / CELL - 0.5;
  u = u < 0 ? 0 : u > N - 1.001 ? N - 1.001 : u;
  v = v < 0 ? 0 : v > N - 1.001 ? N - 1.001 : v;
  const i = u | 0,
    j = v | 0,
    f = u - i,
    g = v - j,
    k = j * N + i;
  return lerp(lerp(grid[k], grid[k + 1], f), lerp(grid[k + N], grid[k + N + 1], f), g);
}
export const waterDepth = (x: number, z: number) => Math.max(0, WATER_Y - heightAt(x, z));

export function makeGround() {
  const n = 264,
    g = new THREE.PlaneGeometry(WORLD - 2, WORLD - 2, n, n).rotateX(-Math.PI / 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  return g;
}
export function makeHeightTex() {
  const half = new Uint16Array(N * N);
  for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(grid[i]);
  const t = new THREE.DataTexture(half, N, N, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
