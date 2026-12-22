import * as THREE from 'three';
import { clamp, vnoise, type PartOpts } from '../../engine/util';

export type V3 = [number, number, number];
type Field = (x: number, y: number, z: number) => number;
interface Prim {
  f: Field;
  k: number;
  cut: boolean;
  /** Paint only: tints the surface it covers and leaves the shape alone. */
  dye: boolean;
  /** Thinnest radius. */
  thin: number;
  col: THREE.Color;
  m: [number, number, number, number];
  lo: V3;
  hi: V3;
}
export interface Clay extends PartOpts {
  /** How softly this piece melts into what is already there. */
  k?: number;
  rot?: V3;
}
export interface Finish {
  /** Lumps: amount, frequency, seed. */
  bump?: V3;
  /** Strength of the baked shading in creases. */
  ao?: number;
  /** Crease heat for PAT.EMBER: how much of the occlusion becomes glow. */
  heat?: number;
  /** Colour towards the bottom of the piece. */
  low?: string;
  lowK?: number;
  /** Last word on the colour of every point. */
  paint?: (c: THREE.Color, p: THREE.Vector3, n: THREE.Vector3) => void;
}

const spin = (r?: V3) => {
  if (!r) return null;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...r, 'YXZ')).invert();
  return new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)).elements;
};

/**
 * Clay for monsters. Simple volumes are blended into one skin, which is then turned into a mesh.
 * Colours melt together the same way, and creases are darkened, so the result reads as painted.
 */
export class Sculpt {
  private ps: Prim[] = [];
  constructor(private cell = 0.035) {}

  private add(f: Field, col: string, o: Clay, lo: V3, hi: V3, thin: number, cut = false, dye = false) {
    this.ps.push({
      f,
      k: o.k ?? 0.05,
      cut,
      dye,
      thin,
      col: new THREE.Color(col),
      m: [o.metal ?? 0, o.emis ?? 0, o.pat ?? 0, o.wind ?? 0],
      lo,
      hi,
    });
    return this;
  }
  private oval(p: V3, r: number | V3, rot?: V3): [Field, V3, V3, number] {
    const [a, b, c] = typeof r === 'number' ? [r, r, r] : r,
      e = spin(rot),
      m = Math.max(a, b, c);
    return [
      (x, y, z) => {
        x -= p[0];
        y -= p[1];
        z -= p[2];
        if (e) {
          const X = e[0] * x + e[3] * y + e[6] * z,
            Y = e[1] * x + e[4] * y + e[7] * z;
          z = e[2] * x + e[5] * y + e[8] * z;
          x = X;
          y = Y;
        }
        const u = x / a,
          v = y / b,
          w = z / c,
          k0 = Math.sqrt(u * u + v * v + w * w),
          s = u / a,
          t = v / b,
          q = w / c,
          k1 = Math.sqrt(s * s + t * t + q * q);
        return k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1;
      },
      [p[0] - m, p[1] - m, p[2] - m],
      [p[0] + m, p[1] + m, p[2] + m],
      Math.min(a, b, c),
    ];
  }
  /** Ellipsoid. */
  ball(p: V3, r: number | V3, col: string, o: Clay = {}) {
    const [f, lo, hi, thin] = this.oval(p, r, o.rot);
    return this.add(f, col, o, lo, hi, thin);
  }
  /** Scoop an ellipsoid out. The colour becomes the inside of the hole. */
  dig(p: V3, r: number | V3, col: string, o: Clay = {}) {
    const [f, lo, hi, thin] = this.oval(p, r, o.rot);
    return this.add(f, col, { k: 0.03, ...o }, lo, hi, thin, true);
  }
  /** Colour an area without changing its shape. */
  dye(p: V3, r: number | V3, col: string, o: Clay = {}) {
    const [f, lo, hi, thin] = this.oval(p, r, o.rot);
    return this.add(f, col, o, lo, hi, thin, false, true);
  }
  /** Tapered limb through any number of points: [x, y, z, radius]. */
  limb(pts: [number, number, number, number][], col: string, o: Clay = {}) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay, az, ra] = pts[i],
        [bx, by, bz, rb] = pts[i + 1],
        dx = bx - ax,
        dy = by - ay,
        dz = bz - az,
        l = dx * dx + dy * dy + dz * dz || 1e-6,
        m = Math.max(ra, rb);
      this.add(
        (x, y, z) => {
          x -= ax;
          y -= ay;
          z -= az;
          const t = clamp((x * dx + y * dy + z * dz) / l, 0, 1);
          x -= dx * t;
          y -= dy * t;
          z -= dz * t;
          return Math.sqrt(x * x + y * y + z * z) - (ra + (rb - ra) * t);
        },
        col,
        o,
        [Math.min(ax, bx) - m, Math.min(ay, by) - m, Math.min(az, bz) - m],
        [Math.max(ax, bx) + m, Math.max(ay, by) + m, Math.max(az, bz) + m],
        Math.min(ra, rb),
      );
    }
    return this;
  }
  /** Box with rounded edges, half sizes. */
  slab(p: V3, h: V3, r: number, col: string, o: Clay = {}) {
    const e = spin(o.rot),
      m = Math.hypot(...h);
    return this.add(
      (x, y, z) => {
        x -= p[0];
        y -= p[1];
        z -= p[2];
        if (e) {
          const X = e[0] * x + e[3] * y + e[6] * z,
            Y = e[1] * x + e[4] * y + e[7] * z;
          z = e[2] * x + e[5] * y + e[8] * z;
          x = X;
          y = Y;
        }
        const a = Math.abs(x) - h[0] + r,
          b = Math.abs(y) - h[1] + r,
          c = Math.abs(z) - h[2] + r;
        return Math.sqrt(Math.max(a, 0) ** 2 + Math.max(b, 0) ** 2 + Math.max(c, 0) ** 2) + Math.min(0, Math.max(a, b, c)) - r;
      },
      col,
      o,
      [p[0] - m, p[1] - m, p[2] - m],
      [p[0] + m, p[1] + m, p[2] + m],
      Math.min(...h),
    );
  }
  /** Do the same thing on both sides. */
  both(f: (s: number, c: this) => void) {
    f(1, this);
    f(-1, this);
    return this;
  }
  each(n: number, f: (i: number, c: this) => void) {
    for (let i = 0; i < n; i++) f(i, this);
    return this;
  }

  bake(o: Finish = {}): THREE.BufferGeometry {
    // As coarse as the thinnest piece allows. Finer triangles than that would be smaller than a pixel.
    // Hollow shells need a finer grid, or they would tear.
    const ps = this.ps,
      thin = Math.min(...ps.filter((p) => !p.dye && !p.cut).map((p) => p.thin)),
      bulk = Math.max(...ps.filter((p) => !p.dye && !p.cut).map((p) => p.thin)),
      shell = ps.some((p) => p.cut && p.thin > bulk * 0.6),
      S = shell ? this.cell * 1.45 : clamp(thin * 1.35, this.cell * 1.5, this.cell * 2.3),
      [ba, bf, bs] = o.bump ?? [0, 1, 0],
      lo: V3 = [1e9, 1e9, 1e9],
      hi: V3 = [-1e9, -1e9, -1e9];
    for (const p of ps)
      if (!p.cut && !p.dye)
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], p.lo[i]);
          hi[i] = Math.max(hi[i], p.hi[i]);
        }
    const pad = S * 2 + ba,
      n = lo.map((v, i) => Math.ceil((hi[i] - v + pad * 2) / S) + 1) as V3,
      [ox, oy, oz] = lo.map((v) => v - pad) as V3;
    const solid = ps.filter((p) => !p.dye),
      field: Field = (x, y, z) => {
        let d = 1e3;
        for (const p of solid) {
          const b = p.f(x, y, z),
            k = p.k;
          if (p.cut) {
            const h = clamp(0.5 - (0.5 * (d + b)) / k, 0, 1);
            d = d + (-b - d) * h + k * h * (1 - h);
          } else {
            const h = clamp(0.5 + (0.5 * (b - d)) / k, 0, 1);
            d = b + (d - b) * h - k * h * (1 - h);
          }
        }
        return ba ? d + (vnoise(x * bf + bs + z * bf * 0.7, y * bf - z * bf * 0.6 + bs) - 0.5) * ba : d;
      };
    // Fill the grid block by block, skipping blocks the surface cannot reach
    const [nx, ny, nz] = n,
      F = new Float32Array(nx * ny * nz),
      B = 4,
      reach = B * S * 0.87 * 1.5 + ba;
    for (let bz = 0; bz < nz; bz += B)
      for (let by = 0; by < ny; by += B)
        for (let bx = 0; bx < nx; bx += B) {
          const c = field(ox + (bx + 1.5) * S, oy + (by + 1.5) * S, oz + (bz + 1.5) * S),
            far = Math.abs(c) > reach;
          for (let z = bz; z < Math.min(nz, bz + B); z++)
            for (let y = by; y < Math.min(ny, by + B); y++)
              for (let x = bx; x < Math.min(nx, bx + B); x++)
                F[x + nx * (y + ny * z)] = far ? c : field(ox + x * S, oy + y * S, oz + z * S);
        }
    // One vertex per crossed cell, one quad per crossed edge
    const id = new Int32Array(F.length).fill(-1),
      P: number[] = [],
      I: number[] = [],
      dx = 1,
      dy = nx,
      dz = nx * ny,
      E = [0, dx, dy, dx + dy, dz, dx + dz, dy + dz, dx + dy + dz],
      pairs = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
    for (let z = 0; z < nz - 1; z++)
      for (let y = 0; y < ny - 1; y++)
        for (let x = 0; x < nx - 1; x++) {
          const o0 = x + nx * (y + ny * z);
          let mask = 0;
          for (let i = 0; i < 8; i++) if (F[o0 + E[i]] < 0) mask |= 1 << i;
          if (mask === 0 || mask === 255) continue;
          let sx = 0,
            sy = 0,
            sz = 0,
            c = 0;
          for (let i = 0; i < 24; i += 2) {
            const a = pairs[i],
              b = pairs[i + 1],
              fa = F[o0 + E[a]],
              fb = F[o0 + E[b]];
            if (fa < 0 === fb < 0) continue;
            const t = fa / (fa - fb);
            sx += (a & 1) + ((b & 1) - (a & 1)) * t;
            sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
            sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t;
            c++;
          }
          id[o0] = P.length / 3;
          P.push(ox + (x + sx / c) * S, oy + (y + sy / c) * S, oz + (z + sz / c) * S);
          const quad = (a: number, b: number, e: number, f: number, flip: boolean) => {
            if (a < 0 || b < 0 || e < 0 || f < 0) return;
            if (flip) I.push(a, e, b, b, e, f);
            else I.push(a, b, e, b, f, e);
          };
          const s0 = F[o0] < 0;
          if (y && z && s0 !== F[o0 + dx] < 0) quad(id[o0 - dy - dz], id[o0 - dz], id[o0 - dy], id[o0], !s0);
          if (x && z && s0 !== F[o0 + dy] < 0) quad(id[o0 - dx - dz], id[o0 - dz], id[o0 - dx], id[o0], s0);
          if (x && y && s0 !== F[o0 + dz] < 0) quad(id[o0 - dx - dy], id[o0 - dy], id[o0 - dx], id[o0], !s0);
        }
    const N = P.length / 3,
      nor = new Float32Array(N * 3),
      col = new Float32Array(N * 3),
      mat = new Float32Array(N * 4),
      e = S * 0.6,
      c = new THREE.Color(),
      v = new THREE.Vector3(),
      w = new THREE.Vector3(),
      low = o.low ? new THREE.Color(o.low) : null,
      ao = o.ao ?? 0.75,
      far = S * 3.2;
    for (let i = 0; i < N; i++) {
      const x = P[i * 3],
        y = P[i * 3 + 1],
        z = P[i * 3 + 2];
      w.set(
        field(x + e, y, z) - field(x - e, y, z),
        field(x, y + e, z) - field(x, y - e, z),
        field(x, y, z + e) - field(x, y, z - e),
      ).normalize();
      nor.set([w.x, w.y, w.z], i * 3);
      // Colour and material follow the same blend as the shape
      let d = 1e3;
      const m = [0, 0, 0, 0];
      for (const p of ps) {
        const b = p.f(x, y, z);
        let h: number;
        if (p.dye) h = 1 - clamp(0.5 - (0.5 * b) / p.k, 0, 1);
        else if (p.cut) {
          h = 1 - clamp(0.5 - (0.5 * (d + b)) / p.k, 0, 1);
          d = d + (-b - d) * (1 - h) + p.k * h * (1 - h);
        } else {
          h = clamp(0.5 + (0.5 * (b - d)) / p.k, 0, 1);
          d = b + (d - b) * h - p.k * h * (1 - h);
        }
        const u = 1 - h;
        if (u <= 0) continue;
        c.lerp(p.col, u);
        m[0] += (p.m[0] - m[0]) * u;
        m[1] += (p.m[1] - m[1]) * u;
        m[3] += (p.m[3] - m[3]) * u;
        if (u > 0.5) m[2] = p.m[2];
      }
      const open = clamp(field(x + w.x * far, y + w.y * far, z + w.z * far) / far, 0, 1),
        dark = 1 - ao * (1 - open);
      if (low) c.lerp(low, clamp(1 - (y - lo[1]) / ((hi[1] - lo[1]) * (o.lowK ?? 0.7)), 0, 1) ** 1.4);
      if (o.heat) m[1] = Math.max(m[1], clamp((1 - open) * o.heat, 0, 1));
      else c.multiplyScalar(dark);
      if (o.paint) o.paint(c, v.set(x, y, z), w);
      col.set([c.r, c.g, c.b], i * 3);
      mat.set(m, i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4));
    g.setIndex(I);
    return g.toNonIndexed();
  }
}
/** Start a new lump of clay. */
export const clay = (cell?: number) => new Sculpt(cell);
