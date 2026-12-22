import * as THREE from 'three';
import { merge, part, PAT, roughen, type PartOpts } from '../engine/util';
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
export const box = (x: number, y: number, z: number, at: V3 = [0, 0, 0], rot?: V3) => {
  const g = new THREE.BoxGeometry(x, y, z);
  if (rot) g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]);
  return g.translate(...at);
};
/** Small things get few sides: at this pixel size nobody can count them. */
const sides = (r: number, n: number) => Math.min(n, r < 0.1 ? 6 : r < 0.3 ? 8 : n);
export const cyl = (a: number, b: number, h: number, n: number, at: V3 = [0, 0, 0]) =>
  new THREE.CylinderGeometry(a, b, h, sides(Math.max(a, b), n)).translate(...at);
export const ball = (r: number, at: V3 = [0, 0, 0], sc: V3 = [1, 1, 1], w = 8, h = 6) =>
  new THREE.SphereGeometry(r, r < 0.09 ? 6 : Math.min(w, r < 0.2 ? 10 : w), r < 0.09 ? 4 : Math.min(h, r < 0.2 ? 7 : h))
    .scale(...sc)
    .translate(...at);
export const torus = (r: number, t: number, at: V3 = [0, 0, 0], n = 14) =>
  new THREE.TorusGeometry(r, t, 4, Math.min(n, r < 0.12 ? 8 : r < 0.3 ? 12 : n)).translate(...at);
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
}
export interface House {
  w: number;
  d: number;
  h: number;
  wall: string;
  roof: string;
  beam?: string;
  brick?: boolean;
  door?: 0 | 1 | 2 | 3;
  chimney?: boolean;
  tall?: number;
  lit?: number;
  shop?: Shopfront;
  dormer?: number;
  ivy?: boolean;
}

export function house(k: Kit, x: number, z: number, ry: number, o: House) {
  const { w, d, h } = o,
    beam = o.beam ?? '#4a3020',
    W = o.brick ? BRICK : ({ pat: PAT.PLASTER } as PartOpts),
    B = PLANK,
    g: G[] = [],
    R = k.R,
    fr = new Frame(k, x, z, ry),
    bx = (a: number, b: number, c: number, px: number, py: number, pz: number, col: string, p: PartOpts, rot?: V3) =>
      g.push(part(box(a, b, c, [px, py, pz], rot), col, p));
  bx(w + 0.16, 0.5, d + 0.16, 0, 0.2, 0, '#6a6a70', BRICK);
  bx(w, h, d, 0, h / 2 + 0.3, 0, o.wall, W);
  const two = h > 3,
    jut = 0.22,
    fl = o.shop ? 2.78 : h * 0.52 + 0.3,
    top = h + 0.3,
    ww = two ? w + jut : w,
    dd = two ? d + jut : d;
  if (two) {
    bx(ww, top - fl, dd, 0, (fl + top) / 2, 0, o.wall, W);
    bx(ww + 0.06, 0.16, dd + 0.06, 0, fl, 0, beam, B);
    // beam ends carry the overhanging floor
    for (let i = 0; i <= Math.round(w / 0.7); i++)
      for (const s of [-1, 1]) bx(0.11, 0.12, 0.3, -w / 2 + 0.08 + (i * (w - 0.16)) / Math.round(w / 0.7), fl - 0.12, (s * d) / 2, beam, B);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(0.17, h, 0.17, (sx * ww) / 2, h / 2 + 0.3, (sz * dd) / 2, beam, B);
  for (const y of two ? [top - 0.08, fl + 0.02] : [top - 0.08, 0.5])
    for (const s of [-1, 1]) {
      bx(ww, 0.14, 0.1, 0, y, (s * dd) / 2 + s * 0.02, beam, B);
      bx(0.1, 0.14, dd, (s * ww) / 2 + s * 0.02, y, 0, beam, B);
    }
  if (!o.brick)
    for (const s of [-1, 1])
      for (const q of [-1, 1]) {
        const y0 = two ? fl : 0.5,
          hh = top - y0,
          l = Math.hypot(hh, 0.7);
        bx(0.1, l, 0.06, q * (ww / 2 - 0.45), y0 + hh / 2, s * (dd / 2 + 0.03), beam, B, [0, 0, q * Math.atan(0.7 / hh)]);
        bx(0.06, l, 0.1, s * (ww / 2 + 0.03), y0 + hh / 2, q * (dd / 2 - 0.45), beam, B, [-q * Math.atan(0.7 / hh), 0, 0]);
      }
  // gable roof along x, with thickness and ridge
  const rh = d * 0.62 * (o.tall ?? 1),
    ov = 0.42,
    L = Math.hypot(dd / 2 + ov, rh),
    a = Math.atan2(rh, dd / 2 + ov);
  for (const s of [-1, 1]) {
    const q = new THREE.BoxGeometry(ww + 0.7, 0.14, L + 0.05).rotateX(s * a).translate(0, top + rh / 2 - 0.12, (s * (dd / 2 + ov)) / 2);
    g.push(part(q, o.roof, { pat: PAT.ROOF }));
    for (const e of [-1, 1]) bx(0.12, 0.2, L, e * (ww / 2 + 0.32), top + rh / 2 - 0.1, (s * (dd / 2 + ov)) / 2, beam, B, [s * a, 0, 0]);
  }
  bx(ww + 0.8, 0.16, 0.2, 0, top + rh - 0.04, 0, beam, B);
  for (const e of [-1, 1]) g.push(part(new THREE.ConeGeometry(0.09, 0.42, 5).translate(e * (ww / 2 + 0.34), top + rh + 0.2, 0), beam, B));
  const tri = new THREE.Shape([new THREE.Vector2(-dd / 2, 0), new THREE.Vector2(dd / 2, 0), new THREE.Vector2(0, rh * 0.93)]);
  for (const s of [-1, 1])
    g.push(
      part(
        new THREE.ExtrudeGeometry(tri, { depth: 0.06, bevelEnabled: false })
          .rotateY(Math.PI / 2)
          .translate(s * (ww / 2 - 0.03) - 0.03, top - 0.05, 0),
        o.wall,
        W,
      ),
    );
  const pane = () => k.pick(['#ffb85a', '#ffcf7a', '#ff9f45']);
  const win = (px: number, py: number, pz: number, side: 0 | 1, s = 1) => {
    const on = R() < (o.lit ?? 0.72),
      p: PartOpts = on ? { pat: PAT.WINDOW, emis: 1.7 } : { metal: 0.7 };
    const A = (q: number, y: number, t: number) => (side ? new THREE.BoxGeometry(t, y, q) : new THREE.BoxGeometry(q, y, t));
    g.push(part(A(0.52 * s, 0.66 * s, 0.09).translate(px, py, pz), on ? pane() : '#1d2a3a', p));
    g.push(part(A(0.05, 0.66 * s, 0.13).translate(px, py, pz), beam, B), part(A(0.52 * s, 0.05, 0.13).translate(px, py, pz), beam, B));
    for (const e of [-1, 1]) {
      g.push(part(A(0.68 * s, 0.08, 0.16).translate(px, py + e * 0.36 * s, pz), beam, B));
      const sh = A(0.2, 0.68 * s, 0.08);
      g.push(
        part(
          side ? sh.translate(px, py, pz + e * 0.4 * s) : sh.translate(px + e * 0.4 * s, py, pz),
          k.pick(['#7a2f2a', '#2f5a5a', '#4a5a2a']),
          B,
        ),
      );
    }
    if (R() < 0.6)
      g.push(
        part(A(0.62 * s, 0.14, 0.2).translate(px, py - 0.46 * s, pz), '#5a3a22', B),
        part(roughen(A(0.6 * s, 0.16, 0.2).translate(px, py - 0.34 * s, pz), 0.02, 9, R() * 9), k.pick(['#c0485a', '#d8a030', '#5a8a3a']), {
          pat: PAT.HIDE,
        }),
      );
  };
  const doorSide = o.shop ? 0 : (o.door ?? 0);
  const rows = two ? [1.35, (fl + top) / 2 + 0.02] : [h * 0.5 + 0.45];
  rows.forEach((y, r) => {
    const wz = (r ? dd : d) / 2 + 0.03,
      wx = (r ? ww : w) / 2 + 0.03,
      nx = Math.max(1, Math.floor(w / 1.5)),
      nz = Math.max(1, Math.floor(d / 1.6));
    for (let i = 0; i < nx; i++)
      for (const s of [-1, 1]) {
        const px = (i - (nx - 1) / 2) * (w / nx);
        if (!r && s > 0 && o.shop) continue;
        if (!r && ((s > 0 && doorSide === 0) || (s < 0 && doorSide === 2)) && Math.abs(px) < 0.75) continue;
        win(px, y, s * wz, 0);
      }
    for (let i = 0; i < nz; i++)
      for (const s of [-1, 1]) {
        const pz = (i - (nz - 1) / 2) * (d / nz);
        if (!r && ((s > 0 && doorSide === 1) || (s < 0 && doorSide === 3)) && Math.abs(pz) < 0.75) continue;
        win(s * wx, y, pz, 1);
      }
  });
  // ---- door
  const D = doorSide % 2,
    ds = doorSide < 2 ? 1 : -1,
    dp = (D ? w : d) / 2 + 0.05,
    off = o.shop?.door ?? 0,
    A = (q: number, y: number, t: number) => (D ? new THREE.BoxGeometry(t, y, q) : new THREE.BoxGeometry(q, y, t)),
    at = (q: G, y: number, out = 0, side = 0) =>
      D ? q.translate(ds * (dp + out), y, off + side) : q.translate(off + side, y, ds * (dp + out));
  g.push(
    part(at(A(0.92, 1.75, 0.1), 1.15), o.shop ? '#7a4a2a' : '#6b4226', B),
    part(at(A(1.14, 0.16, 0.24), 2.08), beam, B),
    part(at(A(1.3, 0.2, 0.7), 0.12, 0.3), '#77777c', STONE),
    part(at(new THREE.SphereGeometry(0.05, 6, 5), 1.1, 0.08, 0.33), '#d9a441', GOLD),
    part(at(A(0.34, 0.34, 0.06), 1.62, 0.04), pane(), { pat: PAT.WINDOW, emis: 1.6 }),
  );
  if (!o.shop)
    g.push(
      part(
        at(
          A(1.5, 0.08, 0.8)
            .rotateX(D ? 0 : ds * 0.35)
            .rotateZ(D ? -ds * 0.35 : 0),
          2.38,
          0.3,
        ),
        o.roof,
        { pat: PAT.ROOF },
      ),
    );
  for (const e of [-1, 1]) {
    g.push(part(at(A(0.12, 1.85, 0.16), 1.15, 0, e * 0.52), beam, B));
    for (const y of [0.6, 1.4]) g.push(part(at(A(0.8, 0.05, 0.03), y, 0.06), '#33363e', IRON));
  }
  if (o.shop) front(g, fr, o, o.shop, beam, dd, fl);
  // ---- dormers look out over the street
  for (let i = 0; i < (o.dormer ?? 0); i++) {
    const px = ((i + 0.5) / o.dormer! - 0.5) * ww * 0.86,
      y = top + rh * 0.36,
      pz = dd / 2 - dd * 0.1;
    bx(0.86, 0.95, 1.0, px, y, pz - 0.4, o.wall, W);
    for (const s of [-1, 1]) bx(0.76, 0.1, 1.35, px + s * 0.28, y + 0.62, pz - 0.38, o.roof, { pat: PAT.ROOF }, [0, 0, -s * 0.72]);
    g.push(part(box(0.44, 0.52, 0.08, [px, y + 0.06, pz + 0.11]), pane(), { pat: PAT.WINDOW, emis: 1.8 }));
    bx(0.05, 0.52, 0.12, px, y + 0.06, pz + 0.11, beam, B);
    for (const e of [-1, 1]) {
      bx(0.6, 0.07, 0.14, px, y + 0.06 + e * 0.29, pz + 0.11, beam, B);
      bx(0.09, 0.98, 0.1, px + e * 0.41, y, pz + 0.12, beam, B);
    }
  }
  if (o.chimney !== false) {
    const cx = ww * 0.28,
      cz = -dd * 0.2;
    bx(0.55, rh * 0.8 + 0.6, 0.55, cx, top + rh * 0.62, cz, '#7a6058', BRICK);
    bx(0.68, 0.14, 0.68, cx, top + rh * 1.02 + 0.3, cz, '#5a4a46', STONE);
    for (const s of [-1, 1]) g.push(part(cyl(0.09, 0.11, 0.24, 7, [cx + s * 0.14, top + rh * 1.02 + 0.46, cz]), '#8a5a44'));
    const [sx, sz] = fr.at(cx, cz);
    k.smokes.push(new THREE.Vector3(sx, heightAt(x, z) + top + rh * 1.05 + 0.6, sz));
  }
  if (o.ivy)
    for (let i = 0; i < 9; i++) {
      const [ix, iz] = fr.at(w / 2 - i * 0.12 - R() * 0.35, dd / 2 + 0.1);
      k.leaves.blob(V(ix, heightAt(x, z) + 0.5 + i * 0.42, iz), 0.34 - i * 0.014, 12, 0.34, k.pick(['#3c7a2c', '#4a8a2e', '#2f6b35']), 1.1);
    }
  k.add(merge(g), x, z, { ry, y: -0.05 });
  k.obstacles.push({ x, z, r: Math.hypot(w, d) / 2 + 0.35, w: w / 2 + 0.25, d: d / 2 + 0.25, a: ry });
  return fr;
}

/** Bay window full of goods, a striped awning, a painted board with the trade's emblem and a lantern. */
function front(g: G[], fr: Frame, o: House, s: Shopfront, beam: string, dd: number, fl: number) {
  const z = o.d / 2,
    { win: wx, width: n } = s,
    add = (q: G, col: string, p: PartOpts = {}) => g.push(part(q, col, p));
  add(box(n + 0.2, 0.62, 0.62, [wx, 0.42, z + 0.26]), beam, PLANK);
  for (let i = 0; i < 3; i++) add(box(n / 3 - 0.1, 0.36, 0.05, [wx + (i - 1) * (n / 3), 0.42, z + 0.59]), s.board ?? '#8a6238', PLANK);
  add(box(n + 0.34, 0.09, 0.76, [wx, 0.77, z + 0.28]), '#9a7448', PLANK);
  add(box(n, 1.18, 0.06, [wx, 1.4, z + 0.03]), '#ffc070', { pat: PAT.WINDOW, emis: 1.05 });
  for (const e of [-1, 1]) {
    add(box(0.12, 1.3, 0.12, [wx + (e * n) / 2, 1.4, z + 0.54]), beam, PLANK);
    add(box(0.1, 1.3, 0.5, [wx + (e * n) / 2, 1.4, z + 0.26]), beam, PLANK);
  }
  add(box(n + 0.24, 0.13, 0.66, [wx, 2.06, z + 0.26]), beam, PLANK);
  g.push(merge(s.goods).translate(wx, 0.82, z + 0.36));
  // awning with a scalloped edge
  const m = Math.max(4, Math.round((n + 0.6) / 0.32)),
    q = (n + 0.6) / m;
  for (let i = 0; i < m; i++) {
    const c = s.awning[i % 2],
      px = wx - (n + 0.6) / 2 + (i + 0.5) * q;
    add(box(q, 0.05, 1.18, [px, 2.33, z + 0.6], [0.36, 0, 0]), c, CLOTH);
    add(
      cyl(q / 2, q / 2, 0.04, 8, [0, 0, 0])
        .rotateX(Math.PI / 2)
        .translate(px, 2.1, z + 1.14),
      c,
      CLOTH,
    );
  }
  for (const e of [-1, 1]) add(box(0.04, 0.04, 1.1, [wx + e * (n / 2 + 0.2), 2.02, z + 0.56]), '#2b2e36', IRON);
  // painted board on the upper floor
  const Y = (fl + o.h + 0.3) / 2 + 0.02;
  add(box(1.36, 1.16, 0.1, [wx, Y, dd / 2 + 0.14]), beam, PLANK);
  add(box(1.2, 1.0, 0.12, [wx, Y, dd / 2 + 0.16]), s.board ?? '#8a6238', PLANK);
  g.push(
    merge(s.sign)
      .scale(0.82, 0.82, 0.82)
      .translate(wx, Y, dd / 2 + 0.26),
  );
  // the same emblem swings over the street
  const sx = s.door + (s.door < wx ? -0.72 : 0.72);
  add(box(0.05, 0.05, 1.0, [sx, 2.62, z + 0.5]), '#2b2e36', IRON);
  add(box(0.04, 0.6, 0.04, [sx, 2.4, z + 0.32], [0.9, 0, 0]), '#2b2e36', IRON);
  add(
    cyl(0.34, 0.34, 0.07, 14)
      .rotateZ(Math.PI / 2)
      .translate(sx, 2.18, z + 0.74),
    beam,
    PLANK,
  );
  add(
    cyl(0.28, 0.28, 0.09, 14)
      .rotateZ(Math.PI / 2)
      .translate(sx, 2.18, z + 0.74),
    s.awning[0],
    CLOTH,
  );
  for (const e of [-1, 1])
    g.push(
      merge(s.sign)
        .scale(0.42, 0.42, 0.42)
        .rotateY((e * Math.PI) / 2)
        .translate(sx + e * 0.05, 2.18, z + 0.74),
    );
  // lantern by the door
  const lx = s.door + (s.door < wx ? 0.74 : -0.74);
  add(box(0.05, 0.05, 0.34, [lx, 1.98, z + 0.17]), '#2b2e36', IRON);
  add(box(0.17, 0.26, 0.17, [lx, 1.78, z + 0.34]), '#ffc46a', { pat: PAT.WINDOW, emis: 2.4 });
  add(new THREE.ConeGeometry(0.17, 0.13, 4).rotateY(0.785).translate(lx, 1.97, z + 0.34), '#2b2e36', IRON);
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
