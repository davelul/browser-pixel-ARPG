import * as THREE from 'three';
import { G, LAYER, WATER_Y } from '../engine/globals';
import { depthMat, groundMat, solidUniforms, waterMat, type SolidU } from '../engine/materials';
import type { Pipeline } from '../engine/pipeline';
import { seeded, vnoise } from '../engine/util';
import { Grass, Kit, Leaves, type Lamp, type Obstacle } from './kit';
import type { Fx } from '../fx/fx';
import { Gate } from './gate';
import { lampTable } from './lamps';
import type { MapDef } from './maps';
import { edgeAt, heightAt, keepInside, makeAreaTex, makeGround, mapSize, setTerrain } from './terrain';
import { mouth } from './zones';

const BIN = 4,
  bin = (x: number, z: number) => Math.floor(x / BIN + 64) * 1024 + Math.floor(z / BIN + 64);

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
  table: ReturnType<typeof lampTable>;
  smokes: THREE.Vector3[];
  lawns: Kit['lawns'];
  houses: Kit['houses'];
  R: number;
  grass: Grass | null = null;
  solid: SolidU = solidUniforms();
  glow: THREE.Color;
  private water?: THREE.Mesh;
  /** gates[i] closes the way out of zone i. The last one shuts the heroes in with the boss. */
  gates: Gate[] = [];
  private area: THREE.DataTexture;
  private bins = new Map<number, Obstacle[]>();

  constructor(
    public def: MapDef,
    private pipe: Pipeline,
    mobile: boolean,
  ) {
    const L = def.look,
      R = (this.R = def.terrain.arena);
    setTerrain(def.terrain);
    this.glow = new THREE.Color(...L.glow);
    this.atmosphere(pipe);
    this.area = makeAreaTex();
    const soil = groundMat(this.glow),
      ground = makeGround(soil);
    // Last of the solid things: whatever stands in front of it is already drawn, so those pixels cost nothing
    ground.renderOrder = 1;
    this.group.add(ground);
    if (def.terrain.basins.length || def.terrain.rise < 0) {
      const s = def.terrain.sheet ?? (def.terrain.rise < 0 || def.terrain.size ? mapSize() - 2 : 46),
        wg = new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2).translate(0, WATER_Y, 0);
      this.water = new THREE.Mesh(wg, waterMat(this.glow));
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
    for (const o of this.obstacles) this.file(o);
    this.lamps = kit.lamps;
    this.table = lampTable(this.lamps, mapSize());
    this.smokes = kit.smokes;
    this.lawns = kit.lawns;
    this.houses = kit.houses;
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
    const J = def.journey;
    if (J && def.gate) {
      const G0 = def.gate;
      this.gates = J.zones.map((z, i) => new Gate(mouth(J.paths[i], z), G0, true));
      this.gates.push(new Gate(mouth(J.paths[J.paths.length - 1], { x: 0, z: 0, r: R }, true), G0, false));
      for (const g of this.gates) {
        this.group.add(g.group);
        if (g.shut) this.wall(g.box, true);
      }
    }
    if (L.canopy) this.canopy(L.canopy, seeded(def.terrain.seed + 9));
    // The title is seen from so low that nothing in it can be prepared ahead
    pipe.setMap(def.id === 'title' ? null : { ground, full: soil, glow: this.glow, still: this.group });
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
    c(G.uFallA, L.fall?.[0] ?? '#a8571d');
    c(G.uFallB, L.fall?.[1] ?? '#c98a2c');
    c(G.uMoss, L.moss);
    c(G.uWaterA, L.water[0]);
    c(G.uWaterB, L.water[1]);
    G.uKind.value.set(L.ground, L.fluid, L.moist, L.wet);
    const m = L.mood ?? [0, 0, 1, 0];
    G.uMood.value.set(m[0], m[1], m[2], m[3]);
    pipe.grade(L.grade);
  }
  /** Sort an obstacle into every bin it can touch, so walking only tests what is close by. */
  private file(o: Obstacle) {
    const r = o.r + 1.6;
    for (let x = Math.floor((o.x - r) / BIN); x <= Math.floor((o.x + r) / BIN); x++)
      for (let z = Math.floor((o.z - r) / BIN); z <= Math.floor((o.z + r) / BIN); z++) {
        const k = bin(x * BIN + 0.1, z * BIN + 0.1),
          l = this.bins.get(k);
        if (l) l.push(o);
        else this.bins.set(k, [o]);
      }
  }
  gate(i: number, shut: boolean) {
    const g = this.gates[i];
    if (!g || g.shut === shut) return false;
    g.shut = shut;
    this.pipe.stir();
    this.wall(g.box, shut);
    return true;
  }
  /** Leaps and blinks may not carry anyone past a closed gate. Moves `to` back to this side of it. */
  bar(from: { x: number; z: number }, to: { x: number; z: number }) {
    for (const g of this.gates) {
      if (!g.shut) continue;
      const { x, z, a, w } = g.m,
        s = Math.sin(a),
        c = Math.cos(a),
        v0 = (from.x - x) * s + (from.z - z) * c,
        v1 = (to.x - x) * s + (to.z - z) * c;
      if (v0 * v1 > 0) continue;
      const t = v0 / (v0 - v1 || 1),
        u = (from.x + (to.x - from.x) * t - x) * c - (from.z + (to.z - from.z) * t - z) * s;
      if (Math.abs(u) > w + 0.5) continue;
      const k = Math.max(0, t - 1.3 / (Math.hypot(to.x - from.x, to.z - from.z) || 1));
      to.x = from.x + (to.x - from.x) * k;
      to.z = from.z + (to.z - from.z) * k;
    }
  }
  /** Raise or lower a wall that was not there when the map was built. */
  wall(o: Obstacle, up: boolean) {
    if (up) {
      this.obstacles.push(o);
      this.file(o);
    } else {
      this.obstacles = this.obstacles.filter((q) => q !== o);
      for (const [k, l] of this.bins)
        if (l.includes(o))
          this.bins.set(
            k,
            l.filter((q) => q !== o),
          );
    }
  }

  /** Foliage overhead that is never drawn. It dapples the light, sways, and shapes the shafts. */
  private canopy(thr: number, R: () => number) {
    const L = new Leaves(R),
      sun = G.uSunDir.value,
      S = mapSize() > 90 ? mapSize() - 10 : this.R * 2.7,
      y = 11,
      sx = (sun.x / sun.y) * y,
      sz = (sun.z / sun.y) * y;
    L.overhead = true;
    for (let i = 0; i < (S * S) / 5; i++) {
      const x = (R() - 0.5) * S,
        z = (R() - 0.5) * S;
      if (vnoise(x * 0.32 + 50, z * 0.32) < thr || edgeAt(x, z) > 9) continue;
      L.blob(new THREE.Vector3(x + sx, y, z + sz), 0.75 + R() * 0.7, 7, 0.95, '#000000', 0.3);
    }
    L.build(this.group);
  }

  /** Push a circle out of scenery and keep it inside the arena. */
  collide(p: THREE.Vector3, r: number, wall = 0.3) {
    for (const o of this.bins.get(bin(p.x, p.z)) ?? []) {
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
    keepInside(p, wall);
  }
  /** Keep something that flies or bounces over the scenery inside the map. */
  keep(p: { x: number; z: number }, r: number) {
    return keepInside(p, r);
  }
  /** Somewhere free between `d0` and `d1` metres from a point. */
  freeSpot(r: number, d0: number, d1: number, cx = 0, cz = 0) {
    const p = new THREE.Vector3(),
      ok = () =>
        edgeAt(p.x, p.z) < -r - 0.4 &&
        heightAt(p.x, p.z) > WATER_Y + 0.02 &&
        (this.bins.get(bin(p.x, p.z)) ?? []).every((o) => Math.hypot(o.x - p.x, o.z - p.z) > o.r + r);
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * 6.283,
        d = d0 + Math.random() * (d1 - d0);
      p.set(cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d);
      if (ok()) break;
    }
    keepInside(p, r + 0.4);
    p.y = heightAt(p.x, p.z);
    return p;
  }
  update(dt: number, fx: Fx, at: THREE.Vector3) {
    this.grass?.update(dt);
    for (const g of this.gates) g.update(dt, fx, Math.hypot(g.m.x - at.x, g.m.z - at.z) < 18);
  }
  dispose() {
    this.pipe.setMap(null);
    this.gates.forEach((g) => g.dispose());
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if ((m as THREE.InstancedMesh).isInstancedMesh) (m as THREE.InstancedMesh).dispose();
      m.geometry.dispose();
      if (m.material !== depthMat) (m.material as THREE.Material).dispose();
    });
    this.area.dispose();
    this.table.dispose();
    this.group.removeFromParent();
  }
}
