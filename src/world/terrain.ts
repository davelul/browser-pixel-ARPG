import * as THREE from 'three';
import { G, LAYER, WATER_Y, WORLD } from '../engine/globals';
import { clamp, lerp, smooth, vnoise } from '../engine/util';

/** x, z, radius x, radius z, depth, rotation */
export type Basin = [number, number, number, number, number, number];
/** A round clearing you can walk in. */
export interface Clearing {
  x: number;
  z: number;
  r: number;
  /** How much of the ground is paved, 0 to 1. */
  pave?: number;
}
/** A walkable strip: points along the way and half its width. */
export interface Path {
  pts: [number, number][];
  w: number;
}
export interface TerrainDef {
  seed: number;
  /** Radius of the arena around the origin: the town square, or where the boss waits. */
  arena: number;
  basins: Basin[];
  rough: number;
  rise: number;
  flat?: number;
  /** Side of the square the map fills. Left out, the map is one round arena as big as WORLD. */
  size?: number;
  clearings?: Clearing[];
  paths?: Path[];
}

/** How far outside the walkable ground anything is still drawn. */
export const RIM = 27;
const FAR = 60;
let N = 0,
  size = WORLD,
  cell = 1,
  grid = new Float32Array(0),
  area = new Float32Array(0),
  trail = new Float32Array(0),
  pave = new Float32Array(0),
  cur: TerrainDef = { seed: 0, arena: 15, basins: [], rough: 1, rise: 1.3 };

const smin = (a: number, b: number, k: number) => {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return lerp(b, a, h) - k * h * (1 - h);
};
/** Signed distance to the edge of the walkable ground. Negative inside. */
function edge(x: number, z: number) {
  const { arena, clearings, paths, seed } = cur;
  let d = Math.hypot(x, z) - arena;
  if (!clearings) return d;
  for (const c of clearings) d = smin(d, Math.hypot(x - c.x, z - c.z) - c.r, 2);
  for (const p of paths ?? [])
    for (let i = 1; i < p.pts.length; i++) {
      const [ax, az] = p.pts[i - 1],
        [bx, bz] = p.pts[i],
        ux = bx - ax,
        uz = bz - az,
        t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1), 0, 1);
      d = smin(d, Math.hypot(x - ax - ux * t, z - az - uz * t) - p.w, 2);
    }
  // A ragged border everywhere except around the boss, whose attacks expect a true circle.
  const k = smooth(arena + 1, arena + 5, Math.hypot(x, z));
  return d > 12 ? d : d + (vnoise(x * 0.24 + seed, z * 0.24 + 31) - 0.5) * 2.6 * k;
}
/** Distance to the middle of the nearest path. */
function track(x: number, z: number) {
  let d = 40;
  for (const p of cur.paths ?? [])
    for (let i = 1; i < p.pts.length; i++) {
      const [ax, az] = p.pts[i - 1],
        ux = p.pts[i][0] - ax,
        uz = p.pts[i][1] - az,
        t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1), 0, 1);
      d = Math.min(d, Math.hypot(x - ax - ux * t, z - az - uz * t));
    }
  return d;
}
function paved(x: number, z: number) {
  if (!cur.clearings) return 1;
  let v = clamp((cur.arena + 3 - Math.hypot(x, z)) / 4, 0, 1);
  for (const c of cur.clearings) v = Math.max(v, (c.pave ?? 0) * clamp((c.r + 3 - Math.hypot(x - c.x, z - c.z)) / 4, 0, 1));
  return v;
}
function raw(x: number, z: number, d: number) {
  const { seed: s, rough, rise } = cur;
  let h = ((vnoise(x * 0.35 + 9 + s, z * 0.35 + 4) - 0.5) * 0.13 + (vnoise(x * 1.1 + s, z * 1.1) - 0.5) * 0.04) * rough;
  if (d > 0.4) h += smooth(0.4, 11, d) * (0.4 * rise + vnoise(x * 0.18 + 3 + s, z * 0.18) * rise);
  for (const [bx, bz, rx, rz, dep, a] of cur.basins) {
    const X = x - bx,
      Z = z - bz,
      m = Math.max(rx, rz) * 1.5;
    if (X > m || X < -m || Z > m || Z < -m) continue;
    const c = Math.cos(a),
      k = Math.sin(a),
      u = (X * c + Z * k) / rx,
      v = (-X * k + Z * c) / rz;
    const q = Math.sqrt(u * u + v * v) + (vnoise(x * 1.5 + bx, z * 1.5) - 0.5) * 0.4;
    if (q < 1.25) {
      const f = 1 - smooth(0.35, 1.2, q);
      h = h * (1 - f) + (WATER_Y - dep) * f;
    }
  }
  return h;
}
/** Bake the terrain once per map; heightAt and edgeAt then cost four array reads. */
export function setTerrain(def: TerrainDef) {
  cur = def;
  size = def.size ?? WORLD;
  N = def.size ? Math.ceil(size / 0.2 / 8) * 8 : 512;
  cell = size / N;
  grid = new Float32Array(N * N);
  area = new Float32Array(N * N);
  trail = new Float32Array(N * N).fill(40);
  pave = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = (i + 0.5) * cell - size / 2,
        z = (j + 0.5) * cell - size / 2,
        d = edge(x, z);
      area[j * N + i] = Math.min(FAR, d);
      if (d < 6) {
        trail[j * N + i] = track(x, z);
        pave[j * N + i] = paved(x, z);
      }
      grid[j * N + i] = def.size && d > RIM + 2 ? def.rise : raw(x, z, d);
    }
}
function sample(g: Float32Array, x: number, z: number) {
  let u = (x + size / 2) / cell - 0.5,
    v = (z + size / 2) / cell - 0.5;
  u = u < 0 ? 0 : u > N - 1.001 ? N - 1.001 : u;
  v = v < 0 ? 0 : v > N - 1.001 ? N - 1.001 : v;
  const i = u | 0,
    j = v | 0,
    f = u - i,
    h = v - j,
    k = j * N + i;
  return lerp(lerp(g[k], g[k + 1], f), lerp(g[k + N], g[k + N + 1], f), h);
}
export const heightAt = (x: number, z: number) => sample(grid, x, z);
/** Metres to the edge of the walkable ground, negative inside. */
export const edgeAt = (x: number, z: number) => sample(area, x, z);
/** Metres to the middle of the nearest path. */
export const trailAt = (x: number, z: number) => sample(trail, x, z);
export const paveAt = (x: number, z: number) => sample(pave, x, z);
export const waterDepth = (x: number, z: number) => Math.max(0, WATER_Y - heightAt(x, z));
export const mapSize = () => size;

/** Hold a point at least `r` inside the walkable ground. */
export function keepInside(p: { x: number; z: number }, r: number) {
  for (let i = 0; i < 3; i++) {
    const d = edgeAt(p.x, p.z) + r;
    if (d <= 0) return i > 0;
    const e = 0.3,
      gx = edgeAt(p.x + e, p.z) - edgeAt(p.x - e, p.z),
      gz = edgeAt(p.x, p.z + e) - edgeAt(p.x, p.z - e),
      L = Math.hypot(gx, gz) || 1;
    p.x -= (gx / L) * d;
    p.z -= (gz / L) * d;
  }
  return true;
}

/** The ground in square tiles, so only what the camera and the sun can see is drawn. */
export function makeGround(mat: THREE.Material) {
  const group = new THREE.Group(),
    T = 14.4,
    seg = 44,
    n = Math.ceil((size - 2) / T),
    e = T / seg;
  let index: THREE.BufferAttribute | null = null;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const cx = (i + 0.5 - n / 2) * T,
        cz = (j + 0.5 - n / 2) * T;
      if (cur.size && edgeAt(cx, cz) > RIM - 4 + T * 0.7) continue;
      const g = new THREE.PlaneGeometry(T, T, seg, seg).rotateX(-Math.PI / 2).translate(cx, 0, cz),
        p = g.attributes.position,
        q = g.attributes.normal;
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k),
          z = p.getZ(k),
          nx = heightAt(x - e, z) - heightAt(x + e, z),
          nz = heightAt(x, z - e) - heightAt(x, z + e),
          L = Math.hypot(nx, 2 * e, nz);
        p.setY(k, heightAt(x, z));
        q.setXYZ(k, nx / L, (2 * e) / L, nz / L);
      }
      g.deleteAttribute('uv');
      if (index) g.setIndex(index);
      else index = g.index;
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.layers.set(LAYER.MAIN);
      group.add(m);
    }
  return group;
}
/** Height, distance to the edge, distance to the nearest path and paving, read by the shaders. */
export function makeAreaTex() {
  const half = new Uint16Array(N * N * 4),
    h = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < N * N; i++) {
    half[i * 4] = h(grid[i]);
    half[i * 4 + 1] = h(area[i]);
    half[i * 4 + 2] = h(trail[i]);
    half[i * 4 + 3] = h(pave[i]);
  }
  const t = new THREE.DataTexture(half, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  G.uArea.value = t;
  G.uAreaSize.value = size;
  return t;
}
