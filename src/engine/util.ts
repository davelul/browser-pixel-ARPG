import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const damp = (k: number, dt: number) => 1 - Math.exp(-k * dt);
export const rnd = (a = 1, b?: number) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
export const angDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Deterministic generator so the forest looks the same on every visit. */
export const hashStr = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const h2 = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export function vnoise(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y);
  let f = x - i,
    g = y - j;
  f = f * f * (3 - 2 * f);
  g = g * g * (3 - 2 * g);
  return lerp(lerp(h2(i, j), h2(i + 1, j), f), lerp(h2(i, j + 1), h2(i + 1, j + 1), f), g);
}

export interface PartOpts {
  metal?: number;
  emis?: number;
  pat?: number;
  wind?: number;
  flat?: boolean;
}
/** Surface patterns understood by solidFrag. */
export const PAT = {
  NONE: 0,
  BARK: 1,
  STONE: 2,
  CLOTH: 3,
  TRIM: 4,
  BLADE: 5,
  RUNE: 6,
  ROOF: 7,
  PLANK: 8,
  PLASTER: 9,
  BRICK: 10,
  DYED: 11,
  CRYSTAL: 60,
  BONE: 12,
  MAGMA: 13,
  FUNGUS: 14,
  VOID: 15,
  STEEL: 16,
  WINDOW: 17,
  HIDE: 18,
  ICE: 19,
  MARBLE: 20,
  GLYPH: 21,
  PINE: 22,
  /** Roof tiles. The geometry carries tile coordinates in place of metal and glow, see buildings.ts. */
  TILES: 23,
  /** Leaded panes with someone at home. */
  GLASS: 24,
  /** Lantern glass: a bright heart that falls off towards the rim. */
  LAMP: 25,
  /** Clear water in a basin. */
  POOL: 26,
  /** Turning light in the mission gate. Metal and glow carry the place on the disc, -1 to 1. */
  PORTAL: 27,
  // Monster skins. Numbered from 30 to leave room for more scenery and gear.
  SKIN: 30,
  FUR: 31,
  SCALE: 32,
  ROOT: 33,
  EMBER: 34,
  IRON: 35,
  ABYSS: 36,
  SHROUD: 37,
  CAP: 38,
  MEMBRANE: 39,
  RIME: 40,
  SNOW: 41,
  WRAP: 42,
  GILD: 43,
  FEATHER: 44,
  STORM: 45,
  STATUE: 46,
} as const;

/** Tag geometry with the per-vertex colour and material data that the uber shader reads. */
export function part(g: THREE.BufferGeometry, col: string, o: PartOpts = {}) {
  let q = g.index ? g.toNonIndexed() : g;
  if (o.flat) {
    q = q.clone();
    q.computeVertexNormals();
  }
  const n = q.attributes.position.count,
    c = new THREE.Color(col),
    a = new Float32Array(n * 3),
    m = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    a.set([c.r, c.g, c.b], i * 3);
    m.set([o.metal ?? 0, o.emis ?? 0, o.pat ?? 0, o.wind ?? 0], i * 4);
  }
  q.setAttribute('aCol', new THREE.BufferAttribute(a, 3));
  q.setAttribute('aMat', new THREE.BufferAttribute(m, 4));
  q.deleteAttribute('uv');
  return q;
}
export const merge = (gs: THREE.BufferGeometry[]) => {
  const g = mergeGeometries(gs, false);
  if (!g) throw new Error('merge failed');
  return g;
};

/** Push vertices around with noise, for rocks and trunks. */
export function roughen(g: THREE.BufferGeometry, amt: number, freq: number, seed: number) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const k = 1 + (vnoise(x * freq + seed, z * freq + y * freq * 1.3) - 0.5) * amt;
    p.setXYZ(i, x * k, y * (1 + (vnoise(x * freq - seed, z * freq + 5) - 0.5) * amt), z * k);
  }
  g.computeVertexNormals();
  return g;
}
