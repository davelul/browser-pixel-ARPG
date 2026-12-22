import * as THREE from 'three';
import { G, LAYER, WATER_Y, WORLD } from '../engine/globals';
import { depthMat, groundMat, solidUniforms, waterMat, type SolidU } from '../engine/materials';
import type { Pipeline } from '../engine/pipeline';
import { merge, part, seeded, vnoise } from '../engine/util';
import { Grass, Kit, type Lamp, type Obstacle } from './kit';
import type { MapDef } from './maps';
import { heightAt, makeGround, makeHeightTex, setTerrain } from './terrain';

/** Grass on the lawns and outside the streets, with a rare tuft between the cobbles. */
const townGrass = (lawns: Kit['lawns'], R: number) => (x: number, z: number) => {
  if (lawns.some(([u, v, r, k]) => k === 1 && Math.hypot(x - u, z - v) < r * 0.94)) return 1;
  return Math.hypot(x, z) < R + 0.6 ? 0.006 : x + z > 0 ? 0.8 : 0.12;
};

/** One loaded map: terrain, scenery, light and collision. */
export class GameMap {
  group = new THREE.Group();
  obstacles: Obstacle[];
  lamps: Lamp[];
  smokes: THREE.Vector3[];
  R: number;
  grass: Grass | null = null;
  solid: SolidU = solidUniforms();
  glow: THREE.Color;
  private water?: THREE.Mesh;

  constructor(
    public def: MapDef,
    pipe: Pipeline,
    mobile: boolean,
  ) {
    const L = def.look,
      R = (this.R = def.terrain.arena);
    setTerrain(def.terrain);
    this.glow = new THREE.Color(...L.glow);
    this.atmosphere(pipe);
    const ground = new THREE.Mesh(makeGround(), groundMat(this.glow));
    ground.layers.set(LAYER.MAIN);
    this.group.add(ground);
    if (def.terrain.basins.length || def.terrain.rise < 0) {
      const s = def.terrain.sheet ?? (def.terrain.rise < 0 ? WORLD - 2 : 46),
        wg = new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2).translate(0, WATER_Y, 0);
      this.water = new THREE.Mesh(wg, waterMat(makeHeightTex(), this.glow));
      this.water.layers.set(LAYER.MAIN);
      this.water.renderOrder = 5;
      this.group.add(this.water);
    }
    pipe.reflect = !!this.water && L.fluid !== 1;
    const kit = new Kit(def.terrain.seed * 977 + 20261222, mobile);
    def.build(kit, R);
    this.solid = kit.build(this.group);
    G.uTown.value.forEach((v, i) => v.set(...(kit.lawns[i] ?? [0, 0, 0, 0])));
    if (L.glow[0] + L.glow[1] > 0) this.solid.uGlow.value.copy(this.glow);
    this.obstacles = kit.obstacles;
    this.lamps = kit.lamps;
    this.smokes = kit.smokes;
    if (def.grass)
      this.grass = new Grass(
        this.group,
        seeded(def.terrain.seed + 5),
        Math.round(def.grass * (mobile ? 0.6 : 1)),
        def.id === 'town' ? R + 1 : R,
        def.id === 'town' ? 0.8 : 1,
        L.flowers,
        L.flowerGlow,
        def.id === 'town' ? townGrass(kit.lawns, R) : undefined,
      );
    if (L.canopy) this.canopy(L.canopy, seeded(def.terrain.seed + 9));
  }

  private atmosphere(pipe: Pipeline) {
    const L = this.def.look,
      c = (u: { value: THREE.Color }, v: string | [number, number, number]) =>
        typeof v === 'string' ? u.value.set(v) : u.value.setRGB(...v);
    G.uSunDir.value.set(...L.sun).normalize();
    c(G.uSunCol, L.sunCol);
    c(G.uAmbHi, L.hi);
    c(G.uAmbLo, L.lo);
    c(G.uFog, L.fog);
    G.uFogR.value.set(L.fogR[0], L.fogR[1], L.fogR[2], this.R);
    c(G.uSkyLo, L.sky[0]);
    c(G.uSkyHi, L.sky[1]);
    c(G.uEnvLo, L.env[0]);
    c(G.uEnvHi, L.env[1]);
    const g = L.grass as [string, string, string];
    c(G.uGrassA, g[0]);
    c(G.uGrassB, g[1]);
    c(G.uGrassC, g[2]);
    c(G.uDirtA, L.dirt[0]);
    c(G.uDirtB, L.dirt[1]);
    c(G.uStoneA, L.stone[0]);
    c(G.uStoneB, L.stone[1]);
    c(G.uMoss, L.moss);
    c(G.uWaterA, L.water[0]);
    c(G.uWaterB, L.water[1]);
    G.uKind.value.set(L.ground, L.fluid, L.moist, L.wet);
    pipe.grade(L.grade);
  }

  /** Foliage overhead that is never drawn. It only dapples the light and shapes the shafts. */
  private canopy(thr: number, R: () => number) {
    const g: THREE.BufferGeometry[] = [],
      sun = G.uSunDir.value,
      S = this.R * 2.7;
    for (let i = 0; i < 260; i++) {
      const x = (R() - 0.5) * S,
        z = (R() - 0.5) * S;
      if (vnoise(x * 0.32 + 50, z * 0.32) < thr) continue;
      const c = new THREE.CircleGeometry(0.45 + R() * 0.85, 6);
      c.lookAt(sun);
      const y = 11;
      g.push(part(c.translate(x + (sun.x / sun.y) * y, y, z + (sun.z / sun.y) * y), '#000000'));
    }
    if (!g.length) return;
    const m = new THREE.Mesh(merge(g), depthMat);
    m.userData.depth = depthMat;
    m.castShadow = true;
    m.layers.set(LAYER.SHADOW);
    this.group.add(m);
  }

  /** Push a circle out of scenery and keep it inside the arena. */
  collide(p: THREE.Vector3, r: number, wall = 0.3) {
    for (const o of this.obstacles) {
      const x = p.x - o.x,
        z = p.z - o.z,
        d = Math.hypot(x, z);
      if (d > o.r + r) continue;
      if (o.w !== undefined) {
        const c = Math.cos(o.a!),
          s = Math.sin(o.a!),
          u = x * c - z * s,
          v = x * s + z * c,
          du = o.w + r - Math.abs(u),
          dv = o.d! + r - Math.abs(v);
        if (du <= 0 || dv <= 0) continue;
        const nu = du < dv ? u + Math.sign(u || 1) * du : u,
          nv = du < dv ? v : v + Math.sign(v || 1) * dv;
        p.x = o.x + nu * c + nv * s;
        p.z = o.z - nu * s + nv * c;
      } else if (d > 1e-4) {
        p.x = o.x + (x / d) * (o.r + r);
        p.z = o.z + (z / d) * (o.r + r);
      }
    }
    const L = Math.hypot(p.x, p.z),
      R = this.R - wall;
    if (L > R) {
      p.x *= R / L;
      p.z *= R / L;
    }
  }
  /** True when scenery blocks the straight line between two points. */
  blocked(ax: number, az: number, bx: number, bz: number, obs: Obstacle[]) {
    const dx = bx - ax,
      dz = bz - az,
      l2 = dx * dx + dz * dz || 1;
    return obs.some((o) => {
      const t = Math.max(0, Math.min(1, ((o.x - ax) * dx + (o.z - az) * dz) / l2));
      return Math.hypot(ax + dx * t - o.x, az + dz * t - o.z) < o.r;
    });
  }
  freeSpot(r: number, d0: number, d1: number) {
    const p = new THREE.Vector3();
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * 6.283,
        d = d0 + Math.random() * (d1 - d0);
      p.set(Math.cos(a) * d, 0, Math.sin(a) * d);
      if (heightAt(p.x, p.z) > WATER_Y + 0.02 && this.obstacles.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > o.r + r)) break;
    }
    p.y = heightAt(p.x, p.z);
    return p;
  }
  update(dt: number) {
    this.grass?.update(dt);
  }
  dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      if (m.material !== depthMat) (m.material as THREE.Material).dispose();
    });
    if (this.water) (this.water.material as THREE.ShaderMaterial).uniforms.uHeight.value.dispose();
    this.group.removeFromParent();
  }
}
