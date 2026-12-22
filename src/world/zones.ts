import type { Clearing, Path, TerrainDef } from './terrain';

/** What it takes to win a place back: clear waves, burn nests, hold the lantern, or bring down a champion. */
export type Goal = 'waves' | 'nests' | 'hold' | 'hunt';
export interface Zone extends Clearing {
  name: string;
  goal: Goal;
  /** Waves to clear (a champion leads the last one of a hunt), nests to burn, or seconds to hold. */
  n: number;
}
/** A detour with something worth finding. Never needed to finish. */
export interface Side extends Clearing {
  name: string;
}
export interface Journey {
  zones: Zone[];
  sides: Side[];
  /** paths[i] leads to zones[i + 1]; the last one leads to the boss. */
  paths: Path[];
  sidePaths: Path[];
}
export const GOAL: Record<Goal, { t: string; s: string }> = {
  waves: { t: 'Beat back the waves', s: 'Defeat all who come, and the lantern will light' },
  nests: { t: 'Destroy the nests', s: 'Break them, or more will keep coming' },
  hold: { t: 'Guard the lantern', s: 'Stand inside the ring until the flame reaches 100%' },
  hunt: { t: 'Defeat the guardian', s: 'Clear the waves, and the biggest one comes last' },
};
/** How close to the lantern a hero must stand to feed it. */
export const HOLD_R = 5;

/** Places are given as degrees around the boss and metres from it. */
export const at = (deg: number, dist: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [Math.round(Math.cos(a) * dist * 10) / 10, Math.round(Math.sin(a) * dist * 10) / 10];
};
/** String the places together with winding paths, and leave the last one open towards the boss. */
export function journey(
  zones: [name: string, deg: number, dist: number, r: number, goal: Goal, n: number, pave: number][],
  sides: [name: string, deg: number, dist: number, r: number, from: number][],
  bend = 5,
): Journey {
  const Z = zones.map(([name, deg, dist, r, goal, n, pave]): Zone => {
      const [x, z] = at(deg, dist);
      return { name, x, z, r, goal, n, pave };
    }),
    S = sides.map(([name, deg, dist, r]): Side => {
      const [x, z] = at(deg, dist);
      return { name, x, z, r, pave: 0.6 };
    }),
    link = (a: { x: number; z: number }, b: { x: number; z: number }, k: number, w: number): Path => {
      const dx = b.x - a.x,
        dz = b.z - a.z,
        L = Math.hypot(dx, dz) || 1,
        pts: [number, number][] = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8,
          s = Math.sin(t * Math.PI * 2) * k * Math.sin(t * Math.PI);
        pts.push([a.x + dx * t - (dz / L) * s, a.z + dz * t + (dx / L) * s]);
      }
      return { pts, w };
    };
  return {
    zones: Z,
    sides: S,
    paths: Z.map((z, i) => link(z, Z[i + 1] ?? { x: 0, z: 0 }, i % 2 ? bend : -bend, 4.2)),
    sidePaths: S.map((s, i) => link(Z[sides[i][4]], s, bend * 0.7, 2.9)),
  };
}
/** Terrain for a journey around a boss arena. */
export const wild = (j: Journey, o: Omit<TerrainDef, 'clearings' | 'paths' | 'size'>): TerrainDef => ({
  ...o,
  size: Math.ceil((Math.max(...[...j.zones, ...j.sides].map((z) => Math.max(Math.abs(z.x), Math.abs(z.z)) + z.r)) + 15) / 4) * 8,
  clearings: [...j.zones, ...j.sides],
  paths: [...j.paths, ...j.sidePaths],
});

/** Where a path leaves a clearing, and which way it runs there. */
export function mouth(p: Path, c: Clearing, end = false) {
  const pts = end ? [...p.pts].reverse() : p.pts,
    R = c.r + 1.4;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1],
      [bx, bz] = pts[i];
    if (Math.hypot(bx - c.x, bz - c.z) < R) continue;
    let u = 0,
      v = 1;
    for (let k = 0; k < 20; k++) {
      const m = (u + v) / 2;
      if (Math.hypot(ax + (bx - ax) * m - c.x, az + (bz - az) * m - c.z) < R) u = m;
      else v = m;
    }
    return { x: ax + (bx - ax) * v, z: az + (bz - az) * v, a: Math.atan2(bx - ax, bz - az), w: p.w + 1.9 };
  }
  const [x, z] = pts[pts.length - 1];
  return { x, z, a: 0, w: p.w + 1.9 };
}
