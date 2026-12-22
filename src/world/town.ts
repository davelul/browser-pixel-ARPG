import * as THREE from 'three';
import { merge, part, PAT, roughen, type PartOpts } from '../engine/util';
import type { Kit } from './kit';
import { heightAt } from './terrain';

export type SpotId =
  'portal' | 'smith' | 'armor' | 'tailor' | 'staves' | 'jewel' | 'herbs' | 'trader' | 'runes' | 'mentor' | 'tavern' | 'mirror';
export interface Spot {
  id: SpotId;
  name: string;
  verb: string;
  x: number;
  z: number;
  r: number;
  npc?: { x: number; z: number; face: number; look: string };
}
/** Everything the hero can walk up to and use. */
export const SPOTS: Spot[] = [
  { id: 'portal', name: 'Oppdragsporten', verb: 'Velg oppdrag', x: -7.4, z: -7.4, r: 2.6 },
  {
    id: 'smith',
    name: 'Smeden Brage',
    verb: 'Handle hos smeden',
    x: -9.4,
    z: 1.2,
    r: 2.1,
    npc: { x: -10.3, z: 1.2, face: 1.57, look: 'smith' },
  },
  { id: 'runes', name: 'Runemester Ylva', verb: 'Lær evner', x: 1.4, z: -9.4, r: 2.1, npc: { x: 1.4, z: -10.3, face: 0, look: 'witch' } },
  {
    id: 'mentor',
    name: 'Læremester Tor',
    verb: 'Sett talenter',
    x: -5.6,
    z: 8.2,
    r: 2.1,
    npc: { x: -6.3, z: 8.5, face: 1.2, look: 'mentor' },
  },
  {
    id: 'tavern',
    name: 'Kroa Den siste lykt',
    verb: 'Finn medspillere',
    x: 8.6,
    z: -5.2,
    r: 2.1,
    npc: { x: 9.2, z: -6.0, face: -0.6, look: 'keeper' },
  },
  { id: 'mirror', name: 'Speilet', verb: 'Bytt helt', x: 6.8, z: 5.6, r: 1.7 },
];

interface House {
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
  sign?: string;
  lit?: number;
}

function house(k: Kit, x: number, z: number, ry: number, o: House) {
  const { w, d, h } = o,
    beam = o.beam ?? '#4a3020',
    W = { pat: o.brick ? PAT.BRICK : PAT.PLASTER } as PartOpts,
    B = { pat: PAT.PLANK } as PartOpts,
    S = { pat: PAT.STONE } as PartOpts,
    g: THREE.BufferGeometry[] = [],
    R = k.R;
  const bx = (
    a: number,
    b: number,
    c: number,
    px: number,
    py: number,
    pz: number,
    col: string,
    p: PartOpts,
    rot?: [number, number, number],
  ) => {
    const q = new THREE.BoxGeometry(a, b, c);
    if (rot) q.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]);
    g.push(part(q.translate(px, py, pz), col, p));
  };
  bx(w + 0.16, 0.5, d + 0.16, 0, 0.2, 0, '#6a6a70', { pat: PAT.BRICK });
  bx(w, h, d, 0, h / 2 + 0.3, 0, o.wall, W);
  const jut = 0.22,
    fl = h * 0.52 + 0.3;
  if (h > 3) {
    bx(w + jut, h * 0.46, d + jut, 0, fl + h * 0.26, 0, o.wall, W);
    bx(w + jut + 0.06, 0.16, d + jut + 0.06, 0, fl, 0, beam, B);
  }
  const top = h + 0.3,
    ww = h > 3 ? w + jut : w,
    dd = h > 3 ? d + jut : d; // timber frame
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(0.17, h, 0.17, (sx * ww) / 2, h / 2 + 0.3, (sz * dd) / 2, beam, B);
  for (const y of h > 3 ? [top - 0.08, fl + 0.02] : [top - 0.08, 0.5]) {
    for (const s of [-1, 1]) {
      bx(ww, 0.14, 0.1, 0, y, (s * dd) / 2 + s * 0.02, beam, B);
      bx(0.1, 0.14, dd, (s * ww) / 2 + s * 0.02, y, 0, beam, B);
    }
  }
  if (!o.brick)
    for (const s of [-1, 1])
      for (const q of [-1, 1]) {
        const y0 = h > 3 ? fl : 0.5,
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
    bx(0.12, 0.2, L, ww / 2 + 0.32, top + rh / 2 - 0.1, (s * (dd / 2 + ov)) / 2, beam, B, [s * a, 0, 0]);
    bx(0.12, 0.2, L, -ww / 2 - 0.32, top + rh / 2 - 0.1, (s * (dd / 2 + ov)) / 2, beam, B, [s * a, 0, 0]);
  }
  bx(ww + 0.8, 0.16, 0.2, 0, top + rh - 0.04, 0, beam, B);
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
  const win = (px: number, py: number, pz: number, side: 0 | 1, s = 1) => {
    const on = R() < (o.lit ?? 0.72),
      c = on ? k.pick(['#ffb85a', '#ffcf7a', '#ff9f45']) : '#1d2a3a',
      p: PartOpts = on ? { pat: PAT.WINDOW, emis: 1.7 } : { metal: 0.7 };
    const A = (q: number, y: number, t: number) => (side ? new THREE.BoxGeometry(t, y, q) : new THREE.BoxGeometry(q, y, t));
    g.push(part(A(0.52 * s, 0.66 * s, 0.09).translate(px, py, pz), c, p));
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
  const doorSide = o.door ?? 0;
  const rows = h > 3 ? [1.35, fl + (h * 0.46) / 2 + 0.05] : [h * 0.5 + 0.45];
  rows.forEach((y, r) => {
    const wz = (r && h > 3 ? dd : d) / 2 + 0.03,
      wx = (r && h > 3 ? ww : w) / 2 + 0.03,
      nx = Math.max(1, Math.floor(w / 1.5)),
      nz = Math.max(1, Math.floor(d / 1.6));
    for (let i = 0; i < nx; i++)
      for (const s of [-1, 1]) {
        const px = (i - (nx - 1) / 2) * (w / nx);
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
  const D = doorSide % 2,
    ds = doorSide < 2 ? 1 : -1,
    dp = (D ? w : d) / 2 + 0.05,
    A = (q: number, y: number, t: number) => (D ? new THREE.BoxGeometry(t, y, q) : new THREE.BoxGeometry(q, y, t)),
    at = (q: THREE.BufferGeometry, y: number, out = 0) => (D ? q.translate(ds * (dp + out), y, 0) : q.translate(0, y, ds * (dp + out)));
  g.push(
    part(at(A(0.92, 1.75, 0.1), 1.15), '#6b4226', B),
    part(at(A(1.14, 0.16, 0.24), 2.08), beam, B),
    part(at(A(1.2, 0.2, 0.6), 0.12, 0.25), '#77777c', S),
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
    const q = A(0.12, 1.85, 0.16);
    g.push(part(D ? q.translate(ds * dp, 1.15, e * 0.52) : q.translate(e * 0.52, 1.15, ds * dp), beam, B));
  }
  if (o.chimney !== false) {
    const cx = ww * 0.28,
      cz = -dd * 0.2;
    bx(0.55, rh * 0.8 + 0.6, 0.55, cx, top + rh * 0.62, cz, '#7a6058', { pat: PAT.BRICK });
    bx(0.68, 0.14, 0.68, cx, top + rh * 1.02 + 0.3, cz, '#5a4a46', S);
    const c = Math.cos(ry),
      s = Math.sin(ry);
    k.smokes.push(new THREE.Vector3(x + cx * c + cz * s, heightAt(x, z) + top + rh * 1.05 + 0.4, z - cx * s + cz * c));
  }
  k.add(merge(g), x, z, { ry, y: -0.05 });
  k.obstacles.push({ x, z, r: Math.hypot(w, d) / 2, w: w / 2 + 0.25, d: d / 2 + 0.25, a: ry });
}

function barrel(k: Kit, x: number, z: number, s = 1) {
  const p = [0, 0.12, 0.35, 0.58, 0.7].map((y, i) => new THREE.Vector2([0.2, 0.24, 0.27, 0.24, 0.2][i], y));
  k.add(
    merge([
      part(new THREE.LatheGeometry(p, 12), '#7a5230', { pat: PAT.PLANK }),
      part(new THREE.CylinderGeometry(0.265, 0.265, 0.05, 12, 1, true).translate(0, 0.2, 0), '#3a3e48', { metal: 0.7 }),
      part(new THREE.CylinderGeometry(0.265, 0.265, 0.05, 12, 1, true).translate(0, 0.5, 0), '#3a3e48', { metal: 0.7 }),
      part(new THREE.CircleGeometry(0.2, 12).rotateX(-1.57).translate(0, 0.69, 0), '#5a3a22', { pat: PAT.PLANK }),
    ]),
    x,
    z,
    { s, ry: k.R() * 6 },
  );
  k.block(x, z, 0.28 * s);
}
function crate(k: Kit, x: number, z: number, s = 0.6) {
  k.add(
    merge([
      part(new THREE.BoxGeometry(s, s, s).translate(0, s / 2, 0), '#8a6238', { pat: PAT.PLANK }),
      ...[-1, 1].flatMap((e) => [
        part(new THREE.BoxGeometry(s + 0.04, 0.07, s + 0.04).translate(0, s / 2 + (e * s) / 2 - e * 0.03, 0), '#5a3a20', {
          pat: PAT.PLANK,
        }),
      ]),
    ]),
    x,
    z,
    { ry: k.R() * 0.8 },
  );
  k.block(x, z, s * 0.6);
}
function stall(k: Kit, x: number, z: number, ry: number, cloth: string, goods: string[]) {
  const P = { pat: PAT.PLANK } as PartOpts,
    g = [
      part(new THREE.BoxGeometry(2.1, 0.1, 0.9).translate(0, 0.85, 0), '#8a6238', P),
      part(new THREE.BoxGeometry(2.0, 0.8, 0.08).translate(0, 0.42, 0.4), '#6b4a2a', P),
    ];
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      g.push(part(new THREE.BoxGeometry(0.09, b > 0 ? 1.95 : 2.3, 0.09).translate(a * 1.0, b > 0 ? 0.97 : 1.15, b * 0.45), '#5a3a20', P));
  for (let i = 0; i < 7; i++)
    g.push(
      part(new THREE.BoxGeometry(0.34, 0.05, 1.35).rotateX(0.33).translate(-1.02 + i * 0.34, 2.12, 0.06), i % 2 ? '#e8dcc0' : cloth, {
        pat: PAT.CLOTH,
      }),
    );
  goods.forEach((c, i) => {
    for (let j = 0; j < 5; j++)
      g.push(
        part(
          new THREE.SphereGeometry(0.075, 7, 5).translate(
            -0.8 + i * 0.55 + (j % 3) * 0.12,
            0.95 + (j > 2 ? 0.09 : 0),
            -0.12 + (j % 2) * 0.16,
          ),
          c,
        ),
      );
  });
  k.add(merge(g), x, z, { ry });
  k.block(x, z, 0.95);
  k.lamp(x, 1.7, z, 3.4, [1.7, 1.0, 0.45]);
}

export function buildTown(k: Kit, R: number) {
  const I = { metal: 0.8 } as PartOpts,
    P = { pat: PAT.PLANK } as PartOpts,
    S = { pat: PAT.STONE } as PartOpts;
  const roofs = ['#8a4434', '#7a3c34', '#4a5a72', '#6a4a3a', '#5a4a6a'],
    walls = ['#d8c8a4', '#cbb890', '#c8a884', '#b8b09a', '#d0b8a8'];
  // --- the four working buildings face the square
  house(k, -13.2, 1.4, 0, { w: 3.6, d: 4.6, h: 3.0, wall: '#8a7a70', roof: '#4a4e5a', brick: true, door: 1, lit: 1 }); // smithy
  house(k, 1.2, -13.6, 0, {
    w: 3.4,
    d: 3.4,
    h: 6.6,
    wall: '#7f7a94',
    roof: '#5a3a86',
    brick: true,
    door: 0,
    tall: 1.9,
    chimney: false,
    lit: 1,
  }); // rune tower
  house(k, 12.2, -8.6, -0.75, { w: 5.4, d: 4.0, h: 4.4, wall: '#d8c49a', roof: '#8a4434', door: 0, lit: 1 }); // tavern
  house(k, -9.8, 11.8, 0.78 * 2, { w: 4.2, d: 3.6, h: 3.4, wall: '#c8b89a', roof: '#4a6a4a', door: 1 }); // the mentor's hall
  // --- dense homes around them
  const homes: [number, number, number, number, number, number][] = [
    [-13.4, -5.0, 0.1, 3.6, 3.4, 4.2],
    [-12.4, -11.6, 0.785, 4.0, 3.6, 4.6],
    [-5.4, -14.2, 0.06, 3.8, 3.4, 4.0],
    [6.8, -13.8, -0.1, 3.6, 3.6, 4.6],
    [15.2, -2.6, -1.4, 3.8, 3.4, 4.2],
    [-16.8, -8.8, 0.2, 3.4, 3.4, 5.2],
    [-9.2, -17.6, 0.1, 4.2, 3.4, 4.8],
    [-1.8, -18.4, 0, 3.6, 3.4, 4.2],
    [4.4, -18.2, 0.08, 3.8, 3.4, 5.4],
    [10.8, -15.4, -0.4, 3.8, 3.4, 4.2],
    [17.2, -7.4, -1.1, 3.8, 3.6, 5.0],
    [-17.6, -2.6, 0, 3.4, 3.4, 4.6],
    [-17.8, 4.0, 0.05, 3.6, 3.4, 5.0],
    [-15.4, 8.0, 0.3, 3.4, 3.2, 3.8],
    [-15.2, -15.2, 0.785, 4.0, 3.6, 5.6],
    [15.6, -13.4, -0.75, 3.8, 3.6, 5.2],
    [-4.6, 15.6, 1.57, 3.6, 3.4, 3.2],
    [16.8, 3.2, 1.6, 3.4, 3.4, 3.4],
    [10.6, 12.8, 0.78, 4.0, 3.4, 3.0],
    [3.6, 16.6, 1.5, 3.6, 3.2, 3.0],
    [15.8, 9.0, 0.9, 3.6, 3.2, 3.2],
    [-10.4, 17.4, 1.5, 3.6, 3.4, 3.8],
  ];
  homes.forEach(([x, z, ry, w, d, h], i) =>
    house(k, x, z, ry, {
      w,
      d,
      h,
      wall: walls[i % 5],
      roof: roofs[(i * 3 + 1) % 5],
      door: x + z > 0 ? 2 : ([1, 0] as const)[x < z ? 0 : 1],
      brick: i % 7 === 3,
    }),
  );
  // --- city wall and gate towers in the haze behind the roofs
  for (let i = 0; i < 15; i++) {
    const a = 2.55 + i * 0.253,
      x = Math.cos(a) * 24,
      z = Math.sin(a) * 24,
      ry = -a + Math.PI / 2;
    k.add(part(new THREE.BoxGeometry(6.4, 5.2, 1.4).translate(0, 2.4, 0), '#66687a', { pat: PAT.BRICK }), x, z, { ry });
    for (let j = -3; j <= 3; j += 2)
      k.add(part(new THREE.BoxGeometry(0.8, 0.8, 1.5).translate(j * 0.95, 5.3, 0), '#66687a', { pat: PAT.BRICK }), x, z, { ry });
    if (i % 5 === 2) {
      k.add(
        merge([
          part(new THREE.CylinderGeometry(1.9, 2.1, 8.4, 12).translate(0, 4, 0), '#70728a', { pat: PAT.BRICK }),
          part(new THREE.ConeGeometry(2.5, 3.4, 12).translate(0, 9.9, 0), '#4a5a72', { pat: PAT.ROOF }),
          part(new THREE.BoxGeometry(0.4, 0.8, 0.1).translate(0, 6.4, 1.95), '#ffb85a', { pat: PAT.WINDOW, emis: 2 }),
        ]),
        x,
        z,
        { ry },
      );
    }
  }
  // --- fountain with the lantern crystal in the middle of the square
  const F = merge([
    part(new THREE.CylinderGeometry(2.3, 2.45, 0.6, 16, 1, true).translate(0, 0.28, 0), '#8a8680', { pat: PAT.BRICK }),
    part(new THREE.TorusGeometry(2.3, 0.14, 6, 24).rotateX(Math.PI / 2).translate(0, 0.6, 0), '#a09a90', S),
    part(new THREE.CylinderGeometry(0.5, 0.75, 0.9, 10).translate(0, 0.45, 0), '#8a8680', S),
    part(new THREE.CylinderGeometry(1.0, 0.35, 0.3, 14).translate(0, 1.0, 0), '#a09a90', S),
    part(new THREE.CylinderGeometry(0.22, 0.32, 1.0, 10).translate(0, 1.55, 0), '#8a8680', S),
    part(new THREE.TorusGeometry(0.42, 0.07, 6, 16).translate(0, 2.45, 0), '#d9a441', { metal: 1 }),
    part(new THREE.OctahedronGeometry(0.3).scale(0.8, 1.4, 0.8).translate(0, 2.45, 0), '#ffd98a', { emis: 2.2, flat: true }),
  ]);
  k.add(F, 0, 0);
  k.add(part(new THREE.CircleGeometry(2.25, 20).rotateX(-Math.PI / 2).translate(0, 0.46, 0), '#2f6a7a', { metal: 0.9 }), 0, 0);
  k.block(0, 0, 2.55);
  k.lamp(0, 2.5, 0, 8.5, [2.6, 1.7, 0.7], 0.05);
  // --- the mission gate
  k.arch(-9.0, -9.0, 0.785, '#7ad0ff', '#7f8894', 1.35);
  k.block(-9.0, -9.0, 2.0);
  k.lamp(-8.2, 1.7, -8.2, 6.5, [0.5, 1.4, 2.6], 0.12);
  k.add(
    merge([
      part(new THREE.BoxGeometry(1.9, 1.3, 0.1).translate(0, 1.45, 0), '#7a5230', P),
      part(new THREE.BoxGeometry(2.1, 0.12, 0.4).translate(0, 2.18, 0), '#7a3c34', { pat: PAT.ROOF }),
      ...[-0.9, 0.9].map((q) => part(new THREE.BoxGeometry(0.12, 2.2, 0.12).translate(q, 1.1, 0), '#4a3020', P)),
      ...[
        [-0.55, 1.6, '#e8dcc0'],
        [0.1, 1.35, '#d8c49a'],
        [0.6, 1.65, '#e8dcc0'],
        [-0.4, 1.15, '#c8a884'],
      ].map(([x, y, c]) => part(new THREE.BoxGeometry(0.38, 0.44, 0.03).translate(x as number, y as number, 0.07), c as string)),
    ]),
    -4.6,
    -9.4,
    { ry: 0.5 },
  );
  k.block(-4.6, -9.4, 0.8);
  // --- smithy yard
  k.add(
    merge([
      part(new THREE.BoxGeometry(1.5, 1.0, 1.3).translate(0, 0.5, 0), '#6a5a54', { pat: PAT.BRICK }),
      part(new THREE.BoxGeometry(1.1, 0.14, 0.9).translate(0, 1.02, 0), '#ff7a24', { emis: 2.6 }),
      part(new THREE.CylinderGeometry(0.3, 0.75, 1.5, 4).rotateY(0.785).translate(0, 2.2, 0), '#4a4e5a', I),
    ]),
    -11.0,
    4.4,
    { ry: 0.1 },
  );
  k.block(-11.0, 4.4, 0.95);
  k.lamp(-10.4, 1.3, 4.0, 5.5, [3.0, 1.15, 0.3], 0.16);
  k.add(
    merge([
      part(new THREE.CylinderGeometry(0.34, 0.4, 0.5, 10).translate(0, 0.25, 0), '#5b4030', { pat: PAT.BARK }),
      part(new THREE.BoxGeometry(0.85, 0.24, 0.32).translate(0, 0.64, 0), '#7a828e', I),
      part(new THREE.ConeGeometry(0.14, 0.46, 8).rotateZ(-Math.PI / 2).translate(0.62, 0.66, 0), '#7a828e', I),
    ]),
    -9.6,
    3.0,
    { ry: 0.5 },
  );
  k.block(-9.6, 3.0, 0.5);
  k.add(
    merge([
      part(new THREE.BoxGeometry(0.08, 1.5, 1.8).translate(0, 0.85, 0), '#6b4a2a', P),
      ...[0, 1, 2, 3].flatMap((i) => [
        part(new THREE.BoxGeometry(0.04, 1.0, 0.09).translate(0.08, 0.95, -0.66 + i * 0.44), '#c9d6e6', I),
        part(new THREE.BoxGeometry(0.07, 0.06, 0.26).translate(0.08, 0.5, -0.66 + i * 0.44), '#d9a441', I),
      ]),
    ]),
    -11.1,
    -1.3,
  );
  k.block(-11.1, -1.3, 0.8);
  // --- rune master's circle, tavern terrace, training yard, mirror
  k.crystals(3.4, -11.2, '#b06aff', [1.2, 0.5, 2.3], 5, 0.8);
  k.crystals(-1.0, -11.4, '#6ad0ff', [0.4, 1.2, 2.2], 4, 0.6);
  for (const [x, z] of [
    [6.4, -7.6],
    [9.8, -3.4],
  ]) {
    k.add(
      merge([
        part(new THREE.CylinderGeometry(0.62, 0.62, 0.07, 14).translate(0, 0.72, 0), '#8a6238', P),
        part(new THREE.CylinderGeometry(0.07, 0.1, 0.72, 8).translate(0, 0.36, 0), '#4a3020', P),
        part(new THREE.CylinderGeometry(0.07, 0.06, 0.16, 8).translate(0.2, 0.83, 0.1), '#c9a45a', I),
        part(new THREE.CylinderGeometry(0.07, 0.06, 0.16, 8).translate(-0.24, 0.83, -0.12), '#c9a45a', I),
        ...[0, 1, 2].map((i) =>
          part(
            new THREE.CylinderGeometry(0.2, 0.18, 0.42, 9).translate(Math.cos(i * 2.1) * 0.95, 0.21, Math.sin(i * 2.1) * 0.95),
            '#6b4a2a',
            P,
          ),
        ),
      ]),
      x,
      z,
    );
    k.block(x, z, 0.75);
  }
  k.add(
    merge([
      part(new THREE.BoxGeometry(1.35, 2.3, 0.18).translate(0, 1.35, 0), '#5a3a6a', S),
      part(new THREE.BoxGeometry(1.02, 1.95, 0.2).translate(0, 1.38, 0.02), '#cfe6ff', { metal: 1 }),
      part(new THREE.TorusGeometry(0.62, 0.07, 6, 20).translate(0, 2.55, 0), '#d9a441', I),
      part(new THREE.OctahedronGeometry(0.14).translate(0, 2.55, 0.05), '#ff7ad0', { emis: 2 }),
      part(new THREE.BoxGeometry(1.7, 0.2, 0.7).translate(0, 0.1, 0), '#6a6a74', S),
    ]),
    7.6,
    6.4,
    { ry: -2.4 + Math.PI },
  );
  k.block(7.6, 6.4, 0.75);
  k.lamp(7.1, 1.6, 6.0, 3.6, [1.6, 0.9, 1.9]);
  for (const [x, z] of [
    [-3.4, 10.8],
    [-1.0, 11.6],
  ]) {
    k.fence(x - 1.2, z + 1.4, x + 1.2, z + 1.4);
  }
  // --- stalls, lanterns, clutter, greenery
  stall(k, 5.2, -9.8, -0.25, '#b8403a', ['#d84a3a', '#e8a030', '#8ab040']);
  stall(k, 10.8, 1.8, -1.45, '#3a6a9a', ['#e0d0a0', '#b06a3a', '#d8c060']);
  stall(k, 0.8, 8.4, 2.9, '#5a8a3a', ['#8a5ab0', '#d84a7a', '#6ab0c0']);
  for (const [x, z] of [
    [-4.2, -4.4],
    [4.6, -4.0],
    [-4.6, 4.4],
    [4.4, 4.6],
    [-7.6, -2.0],
    [2.6, -7.6],
    [9.2, 8.2],
    [-1.6, 12.4],
    [12.6, -4.4],
    [-10.6, 7.4],
  ])
    k.lanternPost(x, z);
  for (const [x, z] of [
    [-11.0, -3.6],
    [-10.6, -3.1],
    [8.6, -9.2],
    [10.0, -1.6],
    [-7.8, 11.2],
    [12.6, 3.8],
    [3.0, -12.0],
  ])
    barrel(k, x, z, k.rnd(0.9, 1.15));
  for (const [x, z] of [
    [-11.4, -3.0],
    [7.8, -10.0],
    [11.8, 0.2],
    [-4.0, 13.2],
    [6.4, 10.6],
    [6.9, 10.0],
  ])
    crate(k, x, z, k.rnd(0.5, 0.75));
  for (const [x, z] of [
    [-7.0, 5.0],
    [6.6, 0.2],
    [2.8, 11.2],
    [-2.2, -11.8],
  ]) {
    k.tree(x, z, 0.62, ['#4a8a2e', '#5c9430', '#3c7a2c'], 0.35);
    k.add(part(new THREE.CylinderGeometry(0.85, 0.95, 0.35, 12, 1, true).translate(0, 0.15, 0), '#77747a', { pat: PAT.BRICK }), x, z);
  }
  // bunting between the lantern posts
  for (const [a, b] of [
    [
      [-4.2, -4.4],
      [4.6, -4.0],
    ],
    [
      [-4.6, 4.4],
      [-4.2, -4.4],
    ],
    [
      [4.4, 4.6],
      [4.6, -4.0],
    ],
  ] as [number, number][][])
    for (let i = 1; i < 16; i++) {
      const t = i / 16,
        x = a[0] + (b[0] - a[0]) * t,
        z = a[1] + (b[1] - a[1]) * t,
        y = 2.5 - Math.sin(t * Math.PI) * 0.7;
      k.add(
        part(new THREE.ConeGeometry(0.12, 0.3, 3).rotateX(Math.PI).scale(1, 1, 0.2), ['#d84a3a', '#e8c050', '#4a8ab0', '#e8dcc0'][i % 4], {
          pat: PAT.CLOTH,
          wind: 0.5,
        }),
        x,
        z,
        { y, ry: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) },
      );
    }
  k.ring(
    26,
    R + 11,
    R + 17,
    3.4,
    (x, z) => k.tree(x, z, 1.2),
    (x, z) => x + z < 4,
  );
  k.ring(40, R + 0.5, R + 6, 1.4, (x, z) => k.bush(x, z, k.pick(['#3c7a2c', '#4a8a2e', '#5c9430'])));
}
