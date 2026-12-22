import * as THREE from 'three';
import { merge, part, PAT, type PartOpts } from '../engine/util';
import { V, type Kit, type Place } from './kit';
import { heightAt } from './terrain';

type G = THREE.BufferGeometry;
type V3 = [number, number, number];
export const PLANK: PartOpts = { pat: PAT.PLANK },
  STONE: PartOpts = { pat: PAT.STONE },
  BRICK: PartOpts = { pat: PAT.BRICK },
  CLOTH: PartOpts = { pat: PAT.CLOTH },
  IRON: PartOpts = { metal: 0.7 },
  GOLD: PartOpts = { metal: 1 };
/** Rounded edges and small extras cost triangles, so phones and houses in the distance go without. */
export const detail = { fine: true };
/** Box whose edges are cut off, shaded so they read as worn round. */
function bevelBox(x: number, y: number, z: number, b: number) {
  const pos: number[] = [],
    nrm: number[] = [],
    H = [x / 2, y / 2, z / 2],
    // corner of the face along axis `a`, seen from corner signs s
    P = (a: number, s: number[]) => H.map((h, i) => s[i] * (i === a ? h : h - b)),
    N = (a: number, s: number[]) => [0, 1, 2].map((i) => (i === a ? s[i] : 0)),
    tri = (v: [number, number[]][]) => {
      const p = v.map(([a, q]) => P(a, q)),
        u = [0, 1, 2].map((i) => p[1][i] - p[0][i]),
        w = [0, 1, 2].map((i) => p[2][i] - p[0][i]),
        n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
        c = [0, 1, 2].map((i) => p[0][i] + p[1][i] + p[2][i]),
        flip = n[0] * c[0] + n[1] * c[1] + n[2] * c[2] < 0;
      for (const i of flip ? [0, 2, 1] : [0, 1, 2]) {
        pos.push(...p[i]);
        nrm.push(...N(...v[i]));
      }
    },
    quad = (a: [number, number[]], c: [number, number[]], d: [number, number[]], e: [number, number[]]) => {
      tri([a, c, d]);
      tri([a, d, e]);
    },
    S = [-1, 1];
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3,
      v = (a + 2) % 3,
      at = (i: number, j: number, k: number) => {
        const q = [0, 0, 0];
        q[a] = i;
        q[u] = j;
        q[v] = k;
        return q;
      };
    for (const i of S) quad([a, at(i, -1, -1)], [a, at(i, 1, -1)], [a, at(i, 1, 1)], [a, at(i, -1, 1)]);
    // the four edges that run along this axis
    for (const j of S) for (const k of S) quad([u, at(-1, j, k)], [u, at(1, j, k)], [v, at(1, j, k)], [v, at(-1, j, k)]);
  }
  for (const i of S) for (const j of S) for (const k of S) tri([0, 1, 2].map((a) => [a, [i, j, k]]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return g;
}
export const box = (x: number, y: number, z: number, at: V3 = [0, 0, 0], rot?: V3) => {
  const m = Math.min(x, y, z),
    big = Math.max(x, y, z),
    g: G =
      detail.fine && m >= 0.09 && big < 3.4 ? bevelBox(x, y, z, Math.min(0.045, m * 0.2)) : new THREE.BoxGeometry(x, y, z).toNonIndexed();
  g.deleteAttribute('uv');
  if (rot) g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]);
  return g.translate(...at);
};
const sides = (r: number, n: number) =>
  Math.min(n, detail.fine ? (r < 0.05 ? 6 : r < 0.12 ? 9 : r < 0.3 ? 12 : n) : r < 0.1 ? 6 : r < 0.3 ? 8 : n);
export const cyl = (a: number, b: number, h: number, n: number, at: V3 = [0, 0, 0]) => {
  // more than six sides was asked for to look round, so let it be round
  const r = Math.max(a, b);
  return new THREE.CylinderGeometry(a, b, h, sides(r, n > 8 && r > 0.12 && detail.fine ? Math.round(n * 1.4) : n)).translate(...at);
};
export const ball = (r: number, at: V3 = [0, 0, 0], sc: V3 = [1, 1, 1], w = 8, h = 6) =>
  new THREE.SphereGeometry(
    r,
    r < 0.05 ? 6 : r < 0.09 ? 7 : Math.min(w, r < 0.2 ? 10 : w),
    r < 0.05 ? 4 : r < 0.09 ? 5 : Math.min(h, r < 0.2 ? 7 : h),
  )
    .scale(...sc)
    .translate(...at);
export const torus = (r: number, t: number, at: V3 = [0, 0, 0], n = 14) =>
  new THREE.TorusGeometry(r, t, detail.fine && t > 0.03 ? 6 : 4, Math.min(n, r < 0.12 ? 10 : r < 0.3 ? 14 : n)).translate(...at);
export const lathe = (p: [number, number][], n: number, from = 0, len = Math.PI * 2) =>
  new THREE.LatheGeometry(
    p.map(([x, y]) => new THREE.Vector2(x, y)),
    n,
    from,
    len,
  );
/** Triangles from a list of corners, facing away from `inside` or upwards. */
function soup(pos: number[], out: (n: THREE.Vector3, i: number) => boolean, mat?: number[]) {
  const a = V(),
    b = V(),
    c = V(),
    e = V();
  for (let i = 0; i < pos.length; i += 9) {
    a.fromArray(pos, i);
    b.fromArray(pos, i + 3);
    c.fromArray(pos, i + 6);
    e.copy(b).sub(a).cross(c.clone().sub(a));
    if (out(e, i / 9)) continue;
    b.toArray(pos, i + 6);
    c.toArray(pos, i + 3);
    if (mat)
      for (let j = 0; j < 2; j++)
        [mat[(i / 3 + 1) * 2 + j], mat[(i / 3 + 2) * 2 + j]] = [mat[(i / 3 + 2) * 2 + j], mat[(i / 3 + 1) * 2 + j]];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
/**
 * Courses of overlapping tiles. `at` gives a point for u from 0 to 1 along the eaves and t from eaves to ridge,
 * lifted off the surface. `count` is how many tiles a course holds.
 */
export function tiles(at: (u: number, t: number, lift: number) => V3, rows: number, m: number, count: (t: number) => number, col: string) {
  const pos: number[] = [],
    mat: number[] = [],
    lip: boolean[] = [],
    away = V(...at(0.5, 0, 0)).sub(V(...at(0.5, 1, 0)));
  for (let i = 0; i < rows; i++) {
    const t0 = i / rows,
      t1 = (i + 1.12) / rows,
      k = count(t0 + 0.5 / rows);
    for (let j = 0; j < m; j++) {
      const u0 = j / m,
        u1 = (j + 1) / m,
        q = [at(u0, t0, 0.075), at(u1, t0, 0.075), at(u1, Math.min(1, t1), 0.012), at(u0, Math.min(1, t1), 0.012)],
        d = [at(u0, t0, -0.02), at(u1, t0, -0.02)],
        uv = [
          [u0 * k, i],
          [u1 * k, i],
          [u1 * k, i + 0.99],
          [u0 * k, i + 0.99],
        ];
      for (const e of [0, 1, 2, 0, 2, 3]) {
        pos.push(...q[e]);
        mat.push(...uv[e]);
      }
      for (const [e, w] of [
        [d[0], [u0 * k, i + 0.4]],
        [d[1], [u1 * k, i + 0.4]],
        [q[1], [u1 * k, i + 0.5]],
        [d[0], [u0 * k, i + 0.4]],
        [q[1], [u1 * k, i + 0.5]],
        [q[0], [u0 * k, i + 0.5]],
      ] as [V3, number[]][]) {
        pos.push(...e);
        mat.push(...w);
      }
      lip.push(false, false, true, true);
    }
  }
  const g = part(
      soup(
        pos,
        (n, i) => {
          if (!lip[i]) return n.y > 0;
          // on a round roof every side has its own outward direction
          const p = V(pos[i * 9], 0, pos[i * 9 + 2]);
          return m > 8 ? n.x * p.x + n.z * p.z > 0 : n.x * away.x + n.z * away.z > 0;
        },
        mat,
      ),
      col,
      { pat: PAT.TILES },
    ),
    A = g.attributes.aMat;
  for (let i = 0; i < A.count; i++) A.setXY(i, mat[i * 2], mat[i * 2 + 1]);
  return g;
}
/** Round roof in courses, centred on the origin with its eaves at y = 0. */
export function spire(r: number, h: number, col: string, n = 16, sides = 0, bend = 0, flare = 0.3) {
  const w = (t: number) => r * (1 - t) * (1 - flare * Math.sin(t * Math.PI) * 0.7) + 0.02;
  return tiles(
    (u, t, l) => {
      const a = u * Math.PI * 2,
        k = w(t) + l * 0.8;
      return [Math.sin(a) * k + bend * t * t, h * t + l * 0.6, Math.cos(a) * k];
    },
    Math.max(4, Math.round(Math.hypot(r, h) / 0.36)),
    sides || n,
    (t) => Math.max(5, Math.round((w(t) * 6.283) / 0.34)),
    col,
  );
}
/** Strips of cloth over a frame, dipping between its ends, with a scalloped edge that hangs free. */
export function canopy(w: number, y0: number, z0: number, y1: number, z1: number, cols: string[], sag = 0.1) {
  const m = Math.max(4, Math.round(w / 0.3)),
    q = w / m,
    n = detail.fine ? 5 : 3,
    g: G[] = [];
  for (let i = 0; i < m; i++) {
    const pos: number[] = [],
      at = (e: number, t: number): V3 => {
        const x = -w / 2 + (i + e) * q,
          bow = Math.sin((x / w + 0.5) * Math.PI);
        return [x, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * sag * (0.55 + bow * 0.6) - bow * 0.035 * t, z0 + (z1 - z0) * t];
      };
    for (let j = 0; j < n; j++) {
      const a = at(0, j / n),
        b = at(1, j / n),
        c = at(1, (j + 1) / n),
        d = at(0, (j + 1) / n);
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    const s = z1 > z0 ? 1 : -1,
      [xa, ya] = at(0, 1),
      [xb, yb] = at(1, 1),
      lip: V3[] = [[xa, ya, z1]];
    const f = detail.fine ? 6 : 4;
    for (let j = 0; j <= f; j++) {
      const a = (j / f) * Math.PI;
      lip.push([xa + (q * (1 - Math.cos(a))) / 2, ya + (yb - ya) * (j / f) - 0.1 - Math.sin(a) * 0.1, z1 + s * 0.02]);
    }
    lip.push([xb, yb, z1]);
    const top = pos.length / 9;
    for (let j = 1; j < lip.length - 1; j++) pos.push(...lip[0], ...lip[j], ...lip[j + 1]);
    const c = part(
        soup(pos, (e, k) => (k < top ? e.y > 0 : e.z * s > 0)),
        cols[i % cols.length],
        CLOTH,
      ),
      p = c.attributes.position,
      M = c.attributes.aMat;
    for (let j = top * 3; j < p.count; j++) M.setW(j, Math.max(0, ya - p.getY(j)) * 2.2);
    g.push(c);
  }
  return merge(g);
}
/** Draws strong paint and dye towards one dusky family, so lamplight is the strongest colour in town. Things that glow are left alone. */
export function dusk(g: G) {
  const c = g.attributes.aCol,
    m = g.attributes.aMat;
  for (let i = 0; i < c.count; i++) {
    const q = m.getZ(i);
    if (q === PAT.PORTAL || q === PAT.POOL || (m.getY(i) > 0.2 && q !== PAT.TILES)) continue;
    const r = c.getX(i),
      gr = c.getY(i),
      b = c.getZ(i),
      hi = Math.max(r, gr, b),
      s = hi > 0 ? 1 - Math.min(r, gr, b) / hi : 0,
      l = r * 0.3 + gr * 0.59 + b * 0.11,
      k = 0.12 + 0.36 * s * s,
      d = 1 - 0.3 * Math.max(0, hi - 0.35);
    c.setXYZ(i, (r + (l * 1.06 - r) * k) * d, (gr + (l - gr) * k) * d, (b + (l * 0.98 - b) * k) * d);
  }
}
/** Six-sided lantern hanging from y = 0. */
export function lantern(s = 1, col = '#ffc46a'): G {
  const I = '#2b2e36',
    g = [
      part(new THREE.CylinderGeometry(0.1, 0.075, 0.24, 6, 1, true).translate(0, -0.24, 0), col, { pat: PAT.LAMP, emis: 2.1 }),
      part(new THREE.ConeGeometry(0.15, 0.12, 6).translate(0, -0.06, 0), I, IRON),
      part(new THREE.CylinderGeometry(0.1, 0.06, 0.05, 6).translate(0, -0.385, 0), I, IRON),
      part(new THREE.CylinderGeometry(0.115, 0.115, 0.025, 6).translate(0, -0.125, 0), I, IRON),
    ];
  if (detail.fine) {
    g.push(part(new THREE.TorusGeometry(0.03, 0.009, 4, 8).translate(0, 0.02, 0), I, IRON), part(ball(0.022, [0, -0.42, 0]), I, IRON));
    for (let i = 0; i < 6; i++)
      g.push(
        part(
          new THREE.CylinderGeometry(0.009, 0.009, 0.25, 4)
            .rotateX(-0.1)
            .translate(0, -0.24, 0.09)
            .rotateY(i * 1.047 + 0.5236),
          I,
          IRON,
        ),
      );
  }
  return merge(g).scale(s, s, s);
}
/** Iron arm that curls under what it carries, from the wall at z = 0 outwards. */
export const bracket = (len: number, y = 0): G =>
  merge([
    part(box(0.035, 0.035, len, [0, y, len / 2]), '#2b2e36', IRON),
    part(
      new THREE.TorusGeometry(len * 0.42, 0.014, 4, 9, Math.PI / 2)
        .rotateY(-Math.PI / 2)
        .rotateX(0)
        .translate(0, y - len * 0.42, 0),
      '#2b2e36',
      IRON,
    ),
    part(ball(0.03, [0, y, len + 0.02]), '#d9a441', GOLD),
  ]);
/** Cloth hanging from y0: the further down, the more the wind takes it. */
export function hang(g: G, y0: number, k = 1) {
  const p = g.attributes.position,
    m = g.attributes.aMat;
  for (let i = 0; i < p.count; i++) m.setW(i, Math.max(0, y0 - p.getY(i)) * k);
  return g;
}

/** Local coordinates for a building: +z is the street side. */
export class Frame {
  constructor(
    readonly k: Kit,
    readonly x: number,
    readonly z: number,
    readonly ry: number,
  ) {}
  at(lx: number, lz: number): [number, number] {
    const c = Math.cos(this.ry),
      s = Math.sin(this.ry);
    return [this.x + lx * c + lz * s, this.z - lx * s + lz * c];
  }
  add(g: G | G[], lx = 0, lz = 0, o: Place = {}) {
    const [x, z] = this.at(lx, lz);
    this.k.add(Array.isArray(g) ? merge(g) : g, x, z, { ...o, ry: this.ry + (o.ry ?? 0) });
  }
  block(lx: number, lz: number, r: number) {
    this.k.block(...this.at(lx, lz), r);
  }
  wall(lx: number, lz: number, w: number, d: number) {
    const [x, z] = this.at(lx, lz);
    this.k.obstacles.push({ x, z, r: Math.hypot(w, d), w, d, a: this.ry });
  }
  lamp(lx: number, y: number, lz: number, r: number, col: V3, flick?: number) {
    const [x, z] = this.at(lx, lz);
    this.k.lamp(x, y, z, r, col, flick);
  }
}

export interface Shopfront {
  /** Where along the front the door and the display window sit. */
  door: number;
  win: number;
  width: number;
  awning: [string, string];
  /** Things on show, placed around the origin with y = 0 on the sill. */
  goods: G[];
  /** Emblem about one unit wide, seen from +z. */
  sign: G[];
  board?: string;
  /** Colour of the door. */
  trim?: string;
}
export interface House {
  w: number;
  d: number;
  h: number;
  wall: string;
  roof: string;
  beam?: string;
  brick?: boolean;
  /** Ground floor in stone under a half-timbered storey. */
  stone?: string;
  door?: 0 | 1 | 2 | 3;
  chimney?: boolean;
  tall?: number;
  lit?: number;
  shop?: Shopfront;
  dormer?: number;
  ivy?: boolean;
  /** Seen from afar: same shape, few details. */
  plain?: boolean;
}
const SHUTTER = ['#7a2f2a', '#2f5a5a', '#4a5a2a', '#3a4a72'];
const PANE = ['#ffb85a', '#ffcf7a', '#ff9f45'];

/** Curved timber from a to b in the plane of a wall, bulging towards `bow`. */
function brace(a: V3, b: V3, bow: V3, r: number, col: string): G {
  const n = 3,
    at = (t: number) =>
      V(...a)
        .lerp(V(...b), t)
        .addScaledVector(V(...bow), Math.sin(t * Math.PI));
  const g: G[] = [];
  for (let i = 0; i < n; i++) {
    const p = at(i / n),
      q = at((i + 1) / n),
      d = q.clone().sub(p),
      c = new THREE.BoxGeometry(r, d.length() + 0.03, r)
        .toNonIndexed()
        .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    c.deleteAttribute('uv');
    g.push(part(c.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), col, PLANK));
  }
  return merge(g);
}

export function house(k: Kit, x: number, z: number, ry: number, o: House) {
  const fine0 = detail.fine;
  k.houses.push({ x, z, ry, w: o.w, d: o.d, roof: o.roof });
  if (o.plain) detail.fine = false;
  const { w, d, h } = o,
    beam = o.beam ?? '#4a3020',
    W = o.brick ? BRICK : ({ pat: PAT.PLASTER } as PartOpts),
    B = PLANK,
    g: G[] = [],
    R = k.R,
    plain = !!o.plain,
    fr = new Frame(k, x, z, ry),
    /** The camera never turns, so nobody sees the walls that face away from it. */
    sees = (nx: number, nz: number) => {
      const [ax, az] = fr.at(nx, nz);
      return ax - x + (az - z) > -0.12;
    },
    bx = (a: number, b: number, c: number, px: number, py: number, pz: number, col: string, p: PartOpts, rot?: V3) =>
      g.push(part(box(a, b, c, [px, py, pz], rot), col, p));
  const two = h > 3,
    jut = 0.26,
    fl = o.shop ? 2.78 : h * 0.52 + 0.3,
    top = h + 0.3,
    ww = two ? w + jut : w,
    dd = two ? d + jut : d,
    low = o.stone ?? o.wall,
    LW = o.stone ? BRICK : W;
  // ---- footing in uneven stones
  bx(w + 0.12, 0.44, d + 0.12, 0, 0.17, 0, '#6a6a70', BRICK);
  if (!plain)
    for (const [side, len] of [
      [0, w],
      [1, d],
    ] as const)
      for (const s of [-1, 1]) {
        if (!sees(side ? s : 0, side ? 0 : s)) continue;
        for (let q = -len / 2; q < len / 2 - 0.1;) {
          const l = Math.min(0.32 + R() * 0.36, len / 2 - q),
            t = 0.3 + R() * 0.16,
            c = k.pick(['#77757e', '#6b6972', '#827e84', '#706a68']);
          if (side) bx(0.16, t, l - 0.03, s * (w / 2 + 0.06), t / 2, q + l / 2, c, STONE);
          else bx(l - 0.03, t, 0.16, q + l / 2, t / 2, s * (d / 2 + 0.06), c, STONE);
          q += l;
        }
      }
  bx(w, two ? fl : h, d, 0, (two ? fl : h) / 2 + (two ? 0 : 0.3), 0, low, LW);
  if (two) {
    bx(ww, top - fl, dd, 0, (fl + top) / 2, 0, o.wall, W);
    bx(ww + 0.08, 0.17, dd + 0.08, 0, fl, 0, beam, B);
    // rounded beam ends carry the overhanging floor
    const n = Math.round(w / 0.62);
    if (!plain)
      for (const s of [-1, 1]) {
        if (sees(0, s))
          for (let i = 0; i <= n; i++) {
            const px = -w / 2 + 0.08 + (i * (w - 0.16)) / n;
            bx(0.13, 0.13, 0.3, px, fl - 0.14, s * (d / 2 + 0.08), beam, B);
            g.push(
              part(
                cyl(0.065, 0.065, 0.13, 8, [0, 0, 0])
                  .rotateZ(1.571)
                  .translate(px, fl - 0.14, s * (d / 2 + 0.23)),
                beam,
                B,
              ),
            );
          }
        if (sees(s, 0))
          for (let i = 0; i <= Math.round(d / 0.7); i++)
            bx(0.3, 0.13, 0.13, s * (w / 2 + 0.08), fl - 0.14, -d / 2 + 0.08 + (i * (d - 0.16)) / Math.round(d / 0.7), beam, B);
      }
  }
  // ---- posts, rails and curved braces
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      if (!sees(sx, sz) && !sees(sx, 0) && !sees(0, sz)) continue;
      if (two) bx(0.2, top - fl, 0.2, (sx * ww) / 2, (fl + top) / 2, (sz * dd) / 2, beam, B);
      if (!o.stone) bx(0.2, two ? fl - 0.2 : h, 0.2, (sx * w) / 2, (two ? fl - 0.2 : h) / 2 + 0.25, (sz * d) / 2, beam, B);
      else if (!plain)
        for (let i = 0; i < 6; i++)
          bx(i % 2 ? 0.34 : 0.24, 0.36, i % 2 ? 0.24 : 0.34, (sx * w) / 2, 0.46 + i * 0.38, (sz * d) / 2, '#8d8990', STONE);
    }
  const y0 = two ? fl : 0.5,
    hh = top - y0;
  for (const s of [-1, 1]) {
    for (const side of [0, 1]) {
      if (!sees(side ? s : 0, side ? 0 : s)) continue;
      const len = side ? dd : ww,
        off = s * ((side ? ww : dd) / 2 + 0.03),
        put = (a: number, y: number, l: number, t: number) =>
          side ? bx(0.11, t, l, off, y, a, beam, B) : bx(l, t, 0.11, a, y, off, beam, B);
      put(0, top - 0.09, len, 0.16);
      if (two) put(0, fl + 0.17, len, 0.12);
      if (o.brick || (o.shop && !side && s > 0 && plain)) continue;
      const pt = (a: number, y: number): V3 => (side ? [off, y, a] : [a, y, off]);
      for (const q of [-1, 1]) {
        const e = q * (len / 2 - 0.08),
          i = q * (len / 2 - Math.min(0.72, len * 0.2));
        g.push(brace(pt(e, y0 + hh * 0.2), pt(i, top - 0.14), side ? [0, 0.02, -q * 0.09] : [-q * 0.09, 0.02, 0], 0.1, beam));
        if (!plain)
          g.push(brace(pt(e, top - hh * 0.28), pt(i, y0 + 0.16), side ? [0, -0.02, -q * 0.09] : [-q * 0.09, -0.02, 0], 0.1, beam));
      }
    }
  }
  // ---- gable roof along x: it swoops to the eaves and has settled a little in the middle
  const rh = d * 0.66 * (o.tall ?? 1),
    ov = 0.46,
    half = dd / 2 + ov,
    rw = ww + 0.72,
    rise = (t: number) => t - 0.13 * Math.sin(t * Math.PI),
    yr = (t: number) => top - 0.3 + (rh + 0.3) * rise(t),
    dip = (u: number) => -0.1 * Math.sin(u * Math.PI),
    L = Math.hypot(half, rh);
  for (const s of [-1, 1]) {
    const far = !sees(0, s),
      rows = Math.round(L / (plain ? 0.42 : 0.33));
    g.push(
      tiles(
        (u, t, l) => [(u - 0.5) * rw, yr(t) + dip(u) + l * 0.8, s * (half * (1 - t) + l * 0.6)],
        far ? 4 : rows,
        far || plain ? 2 : 6,
        () => Math.round(rw / 0.32),
        o.roof,
      ),
    );
    for (const e of [-1, 1]) {
      if (!sees(e, 0)) continue;
      // bargeboards follow the curve of the roof
      const n = plain ? 2 : 5;
      for (let i = 0; i < n; i++) {
        const t0 = i / n,
          t1 = (i + 1) / n,
          a = V(0, yr(t0), s * half * (1 - t0)),
          b = V(0, yr(t1), s * half * (1 - t1)),
          v = b.clone().sub(a);
        bx(0.1, 0.26, v.length() + 0.05, e * (rw / 2 + 0.01), (a.y + b.y) / 2 - 0.03, (a.z + b.z) / 2, beam, B, [
          Math.atan2(-v.y, v.z),
          0,
          0,
        ]);
      }
      if (!plain) g.push(part(ball(0.1, [e * (rw / 2 + 0.01), yr(0) - 0.06, s * half], [0.6, 1.1, 1]), beam, B));
    }
  }
  // ridge tiles, one lapping the next
  const caps = plain ? 1 : Math.round(rw / 0.36);
  for (let i = 0; i < caps; i++) {
    const u = (i + 0.5) / caps;
    g.push(
      part(
        new THREE.CylinderGeometry(0.13, 0.15, rw / caps + 0.05, 7, 1, false)
          .rotateZ(1.62)
          .translate((u - 0.5) * rw, yr(1) + (plain ? -0.06 : dip(u)) + 0.02, 0),
        o.roof,
        { pat: PAT.HIDE },
      ),
    );
  }
  for (const e of [-1, 1])
    if (sees(e, 0) && !plain)
      g.push(
        part(
          lathe(
            [
              [0.02, 0.62],
              [0.05, 0.45],
              [0.03, 0.4],
              [0.1, 0.28],
              [0.1, 0.2],
              [0.04, 0.12],
              [0.07, -0.25],
              [0, -0.34],
            ],
            7,
          ).translate(e * (rw / 2 + 0.01), yr(1) + 0.05, 0),
          beam,
          B,
        ),
      );
  // gable walls, shaped to the underside of the roof
  const tri = new THREE.Shape([V2(-dd / 2, 0), V2(dd / 2, 0)]);
  for (let i = 1; i < 8; i++) {
    const t = 1 - Math.abs(i / 4 - 1);
    tri.lineTo((dd / 2) * (1 - i / 4), Math.max(0, yr(1 - (1 - t) * (dd / 2 / half)) - top - 0.08));
  }
  for (const s of [-1, 1]) {
    if (!sees(s, 0)) continue;
    g.push(
      part(
        new THREE.ExtrudeGeometry(tri, { depth: 0.06, bevelEnabled: false })
          .rotateY(Math.PI / 2)
          .translate(s * (ww / 2 - 0.03) - 0.03, top - 0.02, 0),
        o.wall,
        W,
      ),
    );
    if (plain) continue;
    const gx = s * (ww / 2 + 0.03);
    bx(0.1, rh * 0.86, 0.13, gx, top + rh * 0.4, 0, beam, B);
    bx(0.1, 0.12, dd * 0.5, gx, top + rh * 0.42, 0, beam, B);
    for (const e of [-1, 1]) g.push(brace([gx, top + 0.04, e * dd * 0.3], [gx, top + rh * 0.4, e * 0.1], [0, 0, e * 0.06], 0.09, beam));
  }
  // ---- windows
  const win = (px: number, py: number, pz: number, side: 0 | 1, s = 1, out = 1) => {
    const on = R() < (o.lit ?? 0.72),
      gw = 0.58 * s,
      gh = 0.78 * s,
      col = k.pick(PANE),
      cut = k.pick(SHUTTER);
    // built facing +z, then turned to its wall
    const q: G[] = [];
    const add = (a: number, b: number, c: number, ax: number, ay: number, az: number, cc: string, p: PartOpts, rot?: V3) =>
      q.push(part(box(a, b, c, [ax, ay, az], rot), cc, p));
    add(gw, gh, 0.04, 0, 0, 0.0, on ? col : '#26364a', on ? { pat: PAT.GLASS, emis: 1.55 } : { metal: 0.7 });
    if (plain) {
      add(gw + 0.12, 0.09, 0.12, 0, -gh / 2, 0.03, beam, B);
      add(gw + 0.12, 0.09, 0.12, 0, gh / 2, 0.03, beam, B);
      for (const e of [-1, 1]) add(0.2, gh, 0.07, e * (gw / 2 + 0.12), 0, 0.02, cut, B);
    } else {
      for (const e of [-1, 1]) add(0.09, gh + 0.08, 0.15, e * (gw / 2 + 0.03), 0, 0.04, beam, B);
      add(0.045, gh, 0.07, 0, 0, 0.03, beam, B);
      add(gw, 0.045, 0.07, 0, gh * 0.14, 0.03, beam, B);
      add(gw + 0.34, 0.1, 0.24, 0, -gh / 2 - 0.05, 0.1, beam, B);
      // shallow arch over the window
      for (const e of [-1, 0, 1])
        add((gw + 0.26) / 3 + 0.02, 0.12, 0.2, e * ((gw + 0.26) / 3), gh / 2 + 0.07 - Math.abs(e) * 0.03, 0.07, beam, B, [0, 0, -e * 0.2]);
      for (const e of [-1, 1]) {
        const cx = e * (gw / 2 + 0.2);
        add(0.26, gh + 0.02, 0.05, cx, 0, 0.05, cut, B, [0, -e * 0.24, 0]);
        for (const y of [-0.27, 0.27]) add(0.24, 0.05, 0.03, cx, y * s, 0.09, '#2b2e36', IRON, [0, -e * 0.24, 0]);
        q.push(part(new THREE.OctahedronGeometry(0.045).scale(1, 1.2, 0.4).translate(cx, 0, 0.09), '#1a1416'));
      }
      if (R() < 0.62) {
        add(gw + 0.22, 0.17, 0.22, 0, -gh / 2 - 0.02, 0.24, '#6a4326', B);
        const [wx, wz] = fr.at(side ? px + out * 0.26 : px, side ? pz : pz + out * 0.26),
          y = heightAt(x, z) + py - gh / 2 + 0.11,
          fc = k.pick(['#e0506a', '#f0b040', '#f0e0e8', '#c070d8', '#f07a3a']);
        for (let i = 0; i < 3; i++) {
          const e = (i - 1) * 0.22,
            c = Math.cos(ry),
            n = Math.sin(ry),
            ax = side ? n * e : c * e,
            az = side ? c * e : -n * e;
          k.leaves.blob(V(wx + ax, y, wz + az), 0.13, 5, 0.2, k.pick(['#4a8a2e', '#5c9430']));
          k.leaves.blob(V(wx + ax, y + 0.08, wz + az), 0.13, 6, 0.13, fc);
        }
      }
    }
    const m = merge(q);
    if (side) m.rotateY((out * Math.PI) / 2);
    else if (out < 0) m.rotateY(Math.PI);
    g.push(m.translate(px, py, pz));
  };
  const doorSide = o.shop ? 0 : (o.door ?? 0);
  const rows = two ? [1.42, (fl + top) / 2 + 0.06] : [h * 0.5 + 0.45];
  rows.forEach((y, r) => {
    const wz = (r ? dd : d) / 2 + 0.03,
      wx = (r ? ww : w) / 2 + 0.03,
      nx = Math.max(1, Math.floor(w / 1.55)),
      nz = Math.max(1, Math.floor(d / 1.6));
    for (let i = 0; i < nx; i++)
      for (const s of [-1, 1]) {
        const px = (i - (nx - 1) / 2) * (w / nx);
        if (!sees(0, s) || (!r && s > 0 && o.shop)) continue;
        if (o.shop && r && s > 0 && Math.abs(px - o.shop.win) < 1.05) continue;
        if (!r && ((s > 0 && doorSide === 0) || (s < 0 && doorSide === 2)) && Math.abs(px) < 0.85) continue;
        win(px, y, s * wz, 0, 1, s);
      }
    for (let i = 0; i < nz; i++)
      for (const s of [-1, 1]) {
        const pz = (i - (nz - 1) / 2) * (d / nz);
        if (!sees(s, 0)) continue;
        if (!r && ((s > 0 && doorSide === 1) || (s < 0 && doorSide === 3)) && Math.abs(pz) < 0.85) continue;
        win(s * wx, y, pz, 1, 1, s);
      }
  });
  // ---- door: arched planks in a frame of stone, up a step
  const D = doorSide % 2,
    ds = doorSide < 2 ? 1 : -1;
  if (sees(D ? ds : 0, D ? 0 : ds)) {
    const q: G[] = [],
      wood = o.shop?.trim ?? k.pick(['#7a4a2a', '#5a3a4a', '#3f5a52', '#6b4226']),
      add = (gg: G, c: string, p: PartOpts = {}) => q.push(part(gg, c, p));
    add(box(0.92, 1.5, 0.1, [0, 1.0, 0]), wood, B);
    add(cyl(0.46, 0.46, 0.1, 14, [0, 0, 0]).rotateX(1.571).translate(0, 1.75, 0), wood, B);
    if (plain) add(box(1.2, 0.16, 0.6, [0, 0.1, 0.28]), '#77777c', STONE);
    else {
      for (let i = 0; i < 9; i++) {
        const a = (i / 8) * Math.PI;
        add(
          box(0.22, 0.17, 0.24)
            .rotateZ(a)
            .translate(Math.cos(a) * 0.56, 1.75 + Math.sin(a) * 0.56, 0.05),
          i === 4 ? '#a09aa0' : k.pick(['#8d8990', '#7d7a82', '#96919a']),
          STONE,
        );
      }
      for (const e of [-1, 1])
        for (let i = 0; i < 4; i++)
          add(box(i % 2 ? 0.26 : 0.2, 0.36, 0.24, [e * 0.57, 0.38 + i * 0.37, 0.05]), k.pick(['#8d8990', '#7d7a82', '#96919a']), STONE);
      for (const y of [0.62, 1.45]) {
        add(box(0.7, 0.055, 0.03, [-0.08, y, 0.065]), '#2b2e36', IRON);
        add(new THREE.OctahedronGeometry(0.06).scale(1.4, 1, 0.3).translate(0.28, y, 0.065), '#2b2e36', IRON);
      }
      add(torus(0.065, 0.014, [0.3, 1.02, 0.085], 10), AU0, GOLD);
      add(cyl(0.13, 0.13, 0.04, 12, [0, 0, 0]).rotateX(1.571).translate(0, 1.76, 0.05), k.pick(PANE), { pat: PAT.GLASS, emis: 1.7 });
      add(torus(0.14, 0.025, [0, 1.76, 0.07], 12), beam, B);
      add(box(1.5, 0.15, 0.78, [0, 0.07, 0.34]), '#85828a', STONE);
      add(box(1.18, 0.14, 0.46, [0, 0.21, 0.2]), '#96929a', STONE);
    }
    const m = merge(q);
    if (D) m.rotateY((ds * Math.PI) / 2).translate(ds * (w / 2 + 0.05), 0.05, 0);
    else {
      if (ds < 0) m.rotateY(Math.PI);
      m.translate(o.shop?.door ?? 0, 0.05, ds * (d / 2 + 0.05));
    }
    g.push(m);
  }
  if (o.shop) front(g, fr, o, o.shop, beam, dd, fl);
  // ---- dormers look out over the street
  for (let i = 0; i < (o.dormer ?? 0); i++) {
    const px = ((i + 0.5) / o.dormer! - 0.5) * ww * 0.86,
      y = top + rh * 0.34,
      pz = dd / 2 - dd * 0.08;
    bx(0.9, 0.98, 1.1, px, y, pz - 0.46, o.wall, W);
    const n = plain ? 2 : 4;
    for (const s of [-1, 1])
      g.push(
        tiles(
          (u, t, l) => [px + s * (0.66 * (1 - t) + l * 0.6), y + 0.36 + 0.62 * rise(t) + l * 0.7, pz + 0.26 - u * 1.4],
          n,
          2,
          () => 4,
          o.roof,
        ),
      );
    const fz = pz + 0.09;
    g.push(
      part(
        new THREE.ExtrudeGeometry(new THREE.Shape([V2(-0.45, 0), V2(0.45, 0), V2(0, 0.46)]), {
          depth: 0.05,
          bevelEnabled: false,
        }).translate(px, y + 0.46, fz - 0.05),
        o.wall,
        W,
      ),
    );
    g.push(part(box(0.5, 0.58, 0.05, [px, y + 0.06, fz + 0.02]), k.pick(PANE), { pat: PAT.GLASS, emis: 1.65 }));
    bx(0.045, 0.58, 0.07, px, y + 0.06, fz + 0.05, beam, B);
    for (const e of [-1, 1]) {
      bx(0.7, 0.09, 0.15, px, y + 0.06 + e * 0.33, fz + 0.05, beam, B);
      bx(0.11, 1.0, 0.13, px + e * 0.41, y, fz + 0.03, beam, B);
      if (!plain) bx(0.09, 0.09, 0.92, px + e * 0.34, y + 0.64, fz + 0.2, beam, B, [Math.PI / 2, 0, e * 0.82]);
    }
  }
  if (o.chimney !== false) {
    const cx = ww * 0.28,
      cz = -dd * 0.16,
      cy = top + rh * 1.02 + 0.3;
    bx(0.62, rh * 0.8 + 0.6, 0.62, cx, top + rh * 0.62, cz, '#86685e', BRICK);
    bx(0.74, 0.12, 0.74, cx, cy - 0.14, cz, '#7a5e56', BRICK);
    bx(0.84, 0.13, 0.84, cx, cy, cz, '#6d6264', STONE);
    for (const s of [-1, 1])
      g.push(
        part(
          lathe(
            [
              [0.08, 0.3],
              [0.12, 0.28],
              [0.1, 0.2],
              [0.12, 0],
            ],
            9,
          ).translate(cx + s * 0.17, cy + 0.06, cz),
          '#a8644a',
        ),
      );
    const [sx, sz] = fr.at(cx, cz);
    k.smokes.push(new THREE.Vector3(sx, heightAt(x, z) + top + rh * 1.05 + 0.6, sz));
  }
  if (o.ivy)
    for (let i = 0; i < (plain ? 5 : 15); i++) {
      const t = i / (plain ? 5 : 15),
        [ix, iz] = fr.at(w / 2 - 0.1 - R() * (0.9 - t * 0.6), d / 2 + 0.12 + (t > 0.55 ? jut / 2 : 0));
      k.leaves.blob(
        V(ix, heightAt(x, z) + 0.35 + t * (top - 0.4), iz),
        0.34 - t * 0.12,
        plain ? 9 : 12,
        0.25,
        k.pick(['#3c7a2c', '#4a8a2e', '#2f6b35', '#a8481f']),
        1.1,
      );
    }
  k.add(merge(g), x, z, { ry, y: -0.05 });
  k.obstacles.push({ x, z, r: Math.hypot(w, d) / 2 + 0.35, w: w / 2 + 0.25, d: d / 2 + 0.25, a: ry });
  detail.fine = fine0;
  return fr;
}
const AU0 = '#d9a441',
  V2 = (x: number, y: number) => new THREE.Vector2(x, y);

/** Bay window full of goods, a striped awning, a carved board with the trade's emblem and a lantern. */
function front(g: G[], fr: Frame, o: House, s: Shopfront, beam: string, dd: number, fl: number) {
  const z = o.d / 2,
    { win: wx, width: n } = s,
    board = s.board ?? '#8a6238',
    add = (q: G, col: string, p: PartOpts = {}) => g.push(part(q, col, p));
  // counter with sunken panels, on turned feet
  add(box(n + 0.16, 0.6, 0.6, [wx, 0.44, z + 0.26]), beam, PLANK);
  for (let i = 0; i < 3; i++) {
    const px = wx + (i - 1) * (n / 3);
    add(box(n / 3 - 0.08, 0.44, 0.07, [px, 0.44, z + 0.57]), board, PLANK);
    add(box(n / 3 - 0.24, 0.26, 0.05, [px, 0.44, z + 0.6]), '#' + new THREE.Color(board).multiplyScalar(0.62).getHexString(), PLANK);
    add(new THREE.OctahedronGeometry(0.055).scale(1, 1, 0.4).translate(px, 0.44, z + 0.63), AU0, GOLD);
  }
  add(box(n + 0.38, 0.1, 0.82, [wx, 0.78, z + 0.3]), '#a87c4c', PLANK);
  add(box(n + 0.3, 0.06, 0.05, [wx, 0.7, z + 0.67]), AU0, GOLD);
  add(box(n, 1.18, 0.06, [wx, 1.4, z + 0.03]), '#ffc070', { pat: PAT.GLASS, emis: 1.05 });
  for (const e of [-1, 1]) {
    add(
      lathe(
        [
          [0.05, 1.32],
          [0.075, 1.26],
          [0.045, 1.18],
          [0.06, 0.7],
          [0.045, 0.22],
          [0.08, 0.14],
          [0.08, 0],
        ],
        9,
      ).translate(wx + (e * n) / 2, 0.8, z + 0.54),
      beam,
      PLANK,
    );
    add(box(0.1, 1.3, 0.16, [wx + (e * n) / 2, 1.4, z + 0.08]), beam, PLANK);
  }
  add(box(n + 0.26, 0.15, 0.66, [wx, 2.1, z + 0.26]), beam, PLANK);
  g.push(merge(s.goods).translate(wx, 0.83, z + 0.36));
  g.push(canopy(n + 0.7, 2.66, 0.04, 2.2, 1.26, s.awning).translate(wx, 0, z));
  for (const e of [-1, 1]) {
    add(box(0.035, 0.035, 1.24, [wx + e * (n / 2 + 0.33), 2.4, z + 0.63], [0.36, 0, 0]), '#2b2e36', IRON);
    add(box(0.03, 0.72, 0.03, [wx + e * (n / 2 + 0.33), 2.02, z + 0.4], [0.95, 0, 0]), '#2b2e36', IRON);
  }
  add(
    cyl(0.022, 0.022, n + 0.72, 6)
      .rotateZ(1.571)
      .translate(wx, 2.19, z + 1.25),
    '#2b2e36',
    IRON,
  );
  // carved board on the upper floor: a painted round between two scrolls
  const Y = (fl + o.h + 0.3) / 2 + 0.06,
    bz = dd / 2 + 0.1;
  add(cyl(0.7, 0.7, 0.1, 22).rotateX(1.571).translate(wx, Y, bz), beam, PLANK);
  add(cyl(0.6, 0.6, 0.14, 22).rotateX(1.571).translate(wx, Y, bz), board, PLANK);
  add(torus(0.62, 0.045, [wx, Y, bz + 0.07], 26), AU0, GOLD);
  for (const e of [-1, 1]) {
    add(torus(0.13, 0.04, [wx + e * 0.76, Y - 0.34, bz], 12), beam, PLANK);
    add(box(0.16, 0.5, 0.1, [wx + e * 0.68, Y - 0.02, bz], [0, 0, e * 0.24]), beam, PLANK);
  }
  g.push(
    merge(s.sign)
      .scale(0.86, 0.86, 0.86)
      .translate(wx, Y, bz + 0.1),
  );
  // the same emblem swings over the street
  const sx = s.door + (s.door < wx ? -0.8 : 0.8);
  g.push(bracket(1.02, 0).translate(sx, 2.66, z));
  for (const e of [-1, 1]) add(cyl(0.008, 0.008, 0.16, 4, [sx, 2.57, z + 0.72 + e * 0.17]), '#2b2e36', IRON);
  add(
    cyl(0.35, 0.35, 0.07, 18)
      .rotateZ(1.571)
      .translate(sx, 2.17, z + 0.72),
    beam,
    PLANK,
  );
  add(
    cyl(0.29, 0.29, 0.09, 18)
      .rotateZ(1.571)
      .translate(sx, 2.17, z + 0.72),
    s.awning[0],
    CLOTH,
  );
  add(
    torus(0.32, 0.03, [0, 0, 0], 20)
      .rotateY(1.571)
      .translate(sx, 2.17, z + 0.72),
    AU0,
    GOLD,
  );
  for (const e of [-1, 1])
    g.push(
      merge(s.sign)
        .scale(0.42, 0.42, 0.42)
        .rotateY((e * Math.PI) / 2)
        .translate(sx + e * 0.05, 2.17, z + 0.72),
    );
  // lantern by the door
  const lx = s.door + (s.door < wx ? 0.8 : -0.8);
  g.push(bracket(0.36, 0).translate(lx, 2.06, z), lantern(1.15).translate(lx, 2.02, z + 0.34));
  fr.lamp(wx, 1.5, z + 1.0, 4.6, [2.2, 1.3, 0.55], 0.05);
}

// ------------------------------------------------------------------ emblems and goods, all facing +z
const M = '#c9d6e6',
  AU = '#e8b648';
export const SIGN: Record<string, () => G[]> = {
  smith: () => [
    part(box(0.6, 0.16, 0.12, [0.04, 0.02, 0]), '#8a94a2', IRON),
    part(new THREE.ConeGeometry(0.08, 0.26, 6).rotateZ(1.57).translate(-0.36, 0.03, 0), '#8a94a2', IRON),
    part(box(0.26, 0.2, 0.1, [0.02, -0.14, 0]), '#6a727e', IRON),
    part(box(0.46, 0.1, 0.12, [0.02, -0.27, 0]), '#8a94a2', IRON),
    part(box(0.06, 0.5, 0.06, [0.14, 0.32, 0.03], [0, 0, -0.7]), '#8a6238'),
    part(box(0.3, 0.16, 0.12, [-0.06, 0.44, 0.03], [0, 0, -0.7]), AU, GOLD),
  ],
  armor: () => {
    const s = new THREE.Shape();
    s.moveTo(-0.38, 0.38);
    s.lineTo(0.38, 0.38);
    s.quadraticCurveTo(0.4, -0.18, 0, -0.46);
    s.quadraticCurveTo(-0.4, -0.18, -0.38, 0.38);
    const e = (d: number) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    return [
      part(e(0.05), AU, GOLD),
      part(e(0.08).scale(0.82, 0.82, 1), '#a8323a'),
      part(box(0.1, 0.66, 0.11, [0, -0.02, 0.05]), M, GOLD),
      part(box(0.54, 0.1, 0.11, [0, 0.1, 0.05]), M, GOLD),
    ];
  },
  tailor: () => [
    ...[-1, 1].flatMap((s) => [
      part(box(0.09, 0.66, 0.05, [s * 0.1, 0.14, 0], [0, 0, s * 0.34]), M, GOLD),
      part(torus(0.13, 0.04, [s * 0.2, -0.3, 0]), '#c8485a'),
    ]),
    part(ball(0.05, [0, -0.06, 0.05]), AU, GOLD),
  ],
  staves: () => [
    part(box(0.08, 0.86, 0.07, [0.02, -0.06, 0], [0, 0, 0.5]), '#8a6238', PLANK),
    part(new THREE.OctahedronGeometry(0.17).translate(-0.22, 0.34, 0.04), '#8ae0ff', { emis: 1.8, flat: true }),
    part(torus(0.24, 0.035, [-0.22, 0.34, 0.02], 16), AU, GOLD),
    ...[0, 1, 2].map((i) =>
      part(new THREE.OctahedronGeometry(0.06).translate(0.16 + i * 0.13, 0.36 - i * 0.2, 0.04), '#ffe08a', { emis: 1.6 }),
    ),
  ],
  jewel: () => [
    part(torus(0.27, 0.06, [0, -0.12, 0], 20), AU, GOLD),
    part(new THREE.OctahedronGeometry(0.2).scale(1.1, 0.95, 0.7).translate(0, 0.27, 0.03), '#ff5a8a', { emis: 1.1, flat: true }),
  ],
  herbs: () => [
    part(cyl(0.08, 0.08, 0.2, 8, [0, 0.12, 0]), '#a8e0c8', { metal: 0.6 }),
    part(ball(0.27, [0, -0.16, 0], [1, 1, 0.5], 12, 8), '#5ad07a', { emis: 0.8 }),
    part(cyl(0.11, 0.11, 0.08, 8, [0, 0.26, 0]), '#8a6238'),
    ...[-1, 1].map((s) => part(ball(0.15, [s * 0.2, 0.3, 0.02], [1.2, 0.5, 0.3]).rotateZ(s * 0.25), '#6fc04a')),
  ],
  tavern: () => [
    part(cyl(0.24, 0.21, 0.48, 12, [-0.05, -0.1, 0]), '#b07a3a', PLANK),
    part(torus(0.15, 0.045, [0.24, -0.08, 0]), '#b07a3a', PLANK),
    ...[
      [-0.18, 0.18],
      [-0.02, 0.22],
      [0.11, 0.18],
    ].map(([x, y]) => part(ball(0.12, [x, y, 0.02]), '#fff2d0', { emis: 0.25 })),
  ],
  mentor: () => [
    part(box(0.08, 0.82, 0.05, [0, 0, 0], [0, 0, 0.75]), M, GOLD),
    part(box(0.08, 0.82, 0.05, [0, 0, 0.05], [0, 0, -0.75]), M, GOLD),
    ...[-1, 1].map((s) => part(box(0.28, 0.06, 0.08, [s * 0.2, -0.22, 0.04], [0, 0, -s * 0.8]), AU, GOLD)),
  ],
};

const flask = (x: number, z: number, c: string, s = 1) => [
  part(ball(0.12 * s, [x, 0.12 * s, z]), c, { emis: 0.7 }),
  part(cyl(0.035 * s, 0.035 * s, 0.14 * s, 6, [x, 0.27 * s, z]), '#d8f0e8', { metal: 0.5 }),
  part(cyl(0.045 * s, 0.045 * s, 0.05 * s, 6, [x, 0.36 * s, z]), '#7a5230'),
];
export const bust = (cloth: string, trim: string, x = 0, s = 1): G[] => [
  part(cyl(0.03 * s, 0.03 * s, 0.4 * s, 6, [x, 0.2 * s, 0]), '#6b4a2a'),
  part(cyl(0.16 * s, 0.17 * s, 0.05 * s, 10, [x, 0.03, 0]), '#5a3a22'),
  part(cyl(0.2 * s, 0.14 * s, 0.34 * s, 10, [x, 0.62 * s, 0]).scale(1, 1, 0.8), cloth, CLOTH),
  part(cyl(0.14 * s, 0.24 * s, 0.24 * s, 10, [x, 0.36 * s, 0]).scale(1, 1, 0.8), cloth, CLOTH),
  part(cyl(0.145 * s, 0.145 * s, 0.06 * s, 10, [x, 0.46 * s, 0]).scale(1, 1, 0.84), trim),
  part(ball(0.06 * s, [x, 0.84 * s, 0]), '#c8a070'),
];
export const GOODS: Record<string, () => G[]> = {
  smith: () =>
    [-0.62, -0.22, 0.22, 0.62].flatMap((x, i) => [
      part(box(0.09 + (i % 2) * 0.05, 0.72, 0.03, [x, 0.5, -0.06], [0.12, 0, (i - 1.5) * 0.06]), M, GOLD),
      part(box(0.28, 0.06, 0.07, [x, 0.15, -0.04]), i % 2 ? AU : '#8a94a2', GOLD),
      part(box(0.05, 0.16, 0.05, [x, 0.06, -0.03]), '#5a3823'),
    ]),
  armor: () => [
    ...[-0.5, 0.5].flatMap((x, i) => [
      part(ball(0.19, [x, 0.4, 0], [1, 1.1, 1], 12, 8), i ? AU : M, GOLD),
      part(box(0.28, 0.05, 0.2, [x, 0.38, 0.1]), '#14161c'),
      part(cyl(0.05, 0.1, 0.24, 8, [x, 0.12, 0]), '#6b4a2a'),
      part(new THREE.ConeGeometry(0.05, 0.22, 5).translate(x, 0.68, 0), i ? '#b8303a' : '#3a5a9a'),
    ]),
    part(cyl(0.26, 0.26, 0.06, 16).rotateX(1.4).translate(0, 0.36, -0.06), '#3a5a8a'),
    part(torus(0.26, 0.03, [0, 0, 0], 18).rotateX(-0.16).translate(0, 0.36, -0.04), AU, GOLD),
    part(ball(0.07, [0, 0.36, 0]), AU, GOLD),
  ],
  tailor: () => [
    ...bust('#a83a5a', AU, -0.5, 1),
    ...bust('#3a6a9a', '#e8dcc0', 0.02, 1),
    ...['#d8a030', '#5a8a4a', '#7a4a9a'].map((c, i) =>
      part(
        cyl(0.09, 0.09, 0.5, 9)
          .rotateX(1.57)
          .translate(0.5 + (i % 2) * 0.17, 0.1 + (i > 1 ? 0.16 : 0), 0),
        c,
        CLOTH,
      ),
    ),
  ],
  staves: () =>
    [-0.55, -0.18, 0.2, 0.56].flatMap((x, i) => {
      const c = ['#8ae0ff', '#ff9a4a', '#c08aff', '#8af09a'][i];
      return [
        part(cyl(0.025, 0.035, 0.76, 6, [x, 0.38, 0]), '#6b4a2a', PLANK),
        part(new THREE.OctahedronGeometry(0.09).scale(0.8, 1.3, 0.8).translate(x, 0.84, 0), c, { emis: 1.7, flat: true }),
        part(torus(0.1, 0.02, [x, 0.8, 0]), AU, GOLD),
      ];
    }),
  jewel: () => [
    part(box(1.5, 0.12, 0.3, [0, 0.06, 0]), '#3a2a5a', CLOTH),
    ...[-0.56, -0.19, 0.19, 0.56].flatMap((x, i) => {
      const c = ['#ff5a7a', '#5ad0ff', '#7af08a', '#ffd05a'][i];
      return i % 2
        ? [
            part(torus(0.13, 0.03, [x, 0.28, 0]), AU, GOLD),
            part(new THREE.OctahedronGeometry(0.075).translate(x, 0.44, 0), c, { emis: 1.3, flat: true }),
          ]
        : [
            part(cyl(0.05, 0.13, 0.36, 8, [x, 0.3, 0]), '#2a2036', CLOTH),
            part(torus(0.1, 0.02, [0, 0, 0]).rotateX(1.2).translate(x, 0.4, 0), AU, GOLD),
            part(new THREE.OctahedronGeometry(0.07).translate(x, 0.3, 0.14), c, { emis: 1.3, flat: true }),
          ];
    }),
  ],
  herbs: () => [
    ...flask(-0.6, 0, '#e85a5a', 1.2),
    ...flask(-0.28, 0.02, '#5ad07a'),
    ...flask(0.0, -0.03, '#5ab0f0', 1.3),
    ...flask(0.3, 0.02, '#e8c04a', 0.9),
    ...[0.6].flatMap((x) => [
      part(cyl(0.13, 0.1, 0.18, 9, [x, 0.09, 0]), '#a8603a'),
      part(ball(0.17, [x, 0.28, 0]), '#5a9a3a', { pat: PAT.HIDE }),
    ]),
    ...[-0.5, -0.2, 0.1, 0.4].map((x, i) =>
      part(
        new THREE.ConeGeometry(0.09, 0.34, 6).rotateX(Math.PI).translate(x, 1.02, -0.05),
        ['#7a9a4a', '#a88ac0', '#5a8a3a', '#c8a04a'][i],
        { pat: PAT.HIDE },
      ),
    ),
  ],
  tavern: () => [
    ...[-0.45, 0, 0.45].map((x) => part(cyl(0.1, 0.09, 0.2, 9, [x, 0.1, 0]), '#b07a3a', PLANK)),
    ...[-0.45, 0, 0.45].map((x) => part(ball(0.1, [x, 0.22, 0], [1, 0.6, 1]), '#fff2d0', { emis: 0.2 })),
  ],
};
