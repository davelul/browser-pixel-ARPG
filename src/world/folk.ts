import * as THREE from 'three';
import { Rig, type Bone } from '../engine/rig';
import { angDiff, damp, merge, part, PAT, type PartOpts } from '../engine/util';
import { ball, box, CLOTH, cyl, GOLD, hang, IRON, PLANK, torus } from './buildings';

type G = THREE.BufferGeometry;
const HIDE: PartOpts = { pat: PAT.HIDE },
  dark = (c: string, k = 0.65) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

export type HatKind = 'straw' | 'cap' | 'hood' | 'scarf' | 'witch' | 'band' | 'helm' | 'beret' | 'chef' | 'flowers' | 'top';
export type HairKind = 'short' | 'long' | 'bun' | 'braids' | 'bald' | 'curly' | 'tail';
export type Item =
  | 'hammer'
  | 'broom'
  | 'basket'
  | 'mug'
  | 'book'
  | 'lute'
  | 'staff'
  | 'spear'
  | 'lantern'
  | 'bread'
  | 'rod'
  | 'sword'
  | 'bucket'
  | 'tray'
  | 'flask'
  | 'cloth'
  | 'crate';
/** Everything that makes one townsperson look like themselves. */
export interface Dress {
  skin?: string;
  hair?: string;
  style?: HairKind;
  hat?: HatKind;
  hatC?: string;
  top: string;
  trim?: string;
  pants?: string;
  boots?: string;
  /** Skirt or robe in this colour instead of bare trousers. */
  skirt?: string;
  apron?: string;
  beard?: string;
  cape?: string;
  item?: Item;
  belly?: number;
  size?: number;
  armor?: string;
  glasses?: boolean;
  sash?: string;
}
export type Act =
  | 'idle'
  | 'talk'
  | 'hammer'
  | 'sweep'
  | 'sit'
  | 'drink'
  | 'lute'
  | 'spar'
  | 'fish'
  | 'work'
  | 'guard'
  | 'dance'
  | 'cast'
  | 'read'
  | 'feed'
  | 'hang';

/** Everyone in town shares one bone count, and so one shader program. */
const BONES = 14;
const pad = (b: Bone[]) => {
  for (let i = b.length; i < BONES; i++) b.push(['_' + i, null, 0, 0, 0]);
  return b;
};
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function head(d: Dress): G[] {
  const skin = d.skin ?? '#e0a883',
    hair = d.hair ?? '#6a3a22',
    g: G[] = [
      part(cyl(0.06, 0.07, 0.12, 8, [0, 0.0, 0]), dark(skin, 0.85)),
      part(ball(0.16, [0, 0.16, 0.01], [0.95, 1.06, 1], 14, 10), skin),
      part(new THREE.ConeGeometry(0.03, 0.06, 4).rotateX(1.4).translate(0, 0.14, 0.175), dark(skin, 0.9)),
    ];
  for (const s of [-1, 1])
    g.push(
      part(box(0.034, 0.045, 0.02, [s * 0.06, 0.175, 0.157]), '#1e2238'),
      part(box(0.05, 0.015, 0.02, [s * 0.06, 0.218, 0.156], [0, 0, -s * 0.12]), d.style === 'bald' ? (d.beard ?? hair) : dark(hair, 0.8)),
      part(ball(0.035, [s * 0.155, 0.16, 0]), skin),
      part(ball(0.025, [s * 0.095, 0.12, 0.14], [1, 0.8, 0.4]), '#d98070'),
    );
  if (!d.beard) g.push(part(box(0.06, 0.014, 0.02, [0, 0.085, 0.158]), '#9a4a42'));
  if (d.glasses) for (const s of [-1, 1]) g.push(part(torus(0.04, 0.009, [s * 0.062, 0.175, 0.17], 10), '#d9a441', GOLD));
  const st = d.style ?? 'short';
  if (st !== 'bald') {
    g.push(part(new THREE.SphereGeometry(0.178, 14, 8, 0, 6.3, 0, 1.75).rotateX(-0.42).translate(0, 0.175, -0.012), hair, HIDE));
    if (st === 'long')
      g.push(
        part(box(0.3, 0.34, 0.1, [0, 0.02, -0.12]), hair, HIDE),
        ...[-1, 1].map((s) => part(box(0.06, 0.3, 0.12, [s * 0.155, 0.04, -0.03]), hair, HIDE)),
      );
    if (st === 'bun') g.push(part(ball(0.09, [0, 0.31, -0.12]), hair, HIDE));
    if (st === 'braids')
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          g.push(part(ball(0.048, [s * (0.17 + i * 0.006), 0.07 - i * 0.075, 0.02 + i * 0.015]), i === 3 ? '#c8485a' : hair, HIDE));
    if (st === 'curly')
      for (let i = 0; i < 9; i++)
        g.push(
          part(ball(0.075, [Math.cos(i * 0.7) * 0.15, 0.24 + (i % 3) * 0.035, -0.02 - Math.abs(Math.sin(i * 0.7)) * 0.13]), hair, HIDE),
        );
    if (st === 'tail') g.push(part(new THREE.ConeGeometry(0.07, 0.36, 7).rotateX(Math.PI - 0.35).translate(0, 0.1, -0.22), hair, HIDE));
  }
  if (d.beard)
    g.push(
      part(new THREE.ConeGeometry(0.125, 0.3, 9).rotateX(Math.PI - 0.12).translate(0, -0.02, 0.09), d.beard, HIDE),
      part(ball(0.06, [-0.045, 0.095, 0.15], [1.2, 0.5, 0.6]), d.beard, HIDE),
      part(ball(0.06, [0.045, 0.095, 0.15], [1.2, 0.5, 0.6]), d.beard, HIDE),
    );
  const c = d.hatC ?? d.top,
    brim = (r: number, y = 0.25, h = 0.025) =>
      part(
        cyl(r, r * 1.03, h, 18, [0, 0, 0])
          .rotateX(-0.1)
          .translate(0, y, 0),
        c,
        CLOTH,
      );
  switch (d.hat) {
    case 'straw':
      g.push(
        brim(0.36),
        part(cyl(0.13, 0.19, 0.15, 12, [0, 0.33, -0.01]), c, CLOTH),
        part(cyl(0.185, 0.193, 0.045, 12, [0, 0.28, -0.01]), d.trim ?? '#a83a3a', CLOTH),
      );
      break;
    case 'cap':
      g.push(
        part(new THREE.SphereGeometry(0.192, 12, 6, 0, 6.3, 0, 1.45).translate(0, 0.2, -0.01), c, CLOTH),
        part(box(0.22, 0.025, 0.14, [0, 0.245, 0.19], [0.2, 0, 0]), dark(c), CLOTH),
      );
      break;
    case 'hood':
      g.push(
        part(new THREE.SphereGeometry(0.21, 14, 9, 0, 6.3, 0, 2.1).scale(1, 1.1, 1.05).rotateX(-0.45).translate(0, 0.17, -0.03), c, CLOTH),
        part(new THREE.ConeGeometry(0.09, 0.2, 8).rotateX(-1).translate(0, 0.3, -0.2), c, CLOTH),
      );
      break;
    case 'scarf':
      g.push(
        part(new THREE.SphereGeometry(0.19, 14, 8, 0, 6.3, 0, 1.7).rotateX(-0.4).translate(0, 0.18, -0.015), c, CLOTH),
        part(
          new THREE.ConeGeometry(0.1, 0.2, 4)
            .rotateX(Math.PI - 0.3)
            .scale(1, 1, 0.5)
            .translate(0, 0.08, -0.17),
          c,
          CLOTH,
        ),
      );
      break;
    case 'witch': {
      const q = new THREE.LatheGeometry(
          [
            [0.19, 0],
            [0.18, 0.06],
            [0.12, 0.24],
            [0.06, 0.44],
            [0, 0.58],
          ].map(([x, y]) => new THREE.Vector2(x, y)),
          12,
        ),
        p = q.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = p.getY(i) / 0.58;
        p.setZ(i, p.getZ(i) - t * t * 0.26);
        p.setX(i, p.getX(i) + Math.sin(t * 4.5) * 0.05 * t);
      }
      q.computeVertexNormals();
      g.push(
        brim(0.36),
        part(q.translate(0, 0.24, 0), c, CLOTH),
        part(cyl(0.186, 0.196, 0.055, 12, [0, 0.29, 0]), d.trim ?? '#d9a441', { metal: 0.6 }),
      );
      break;
    }
    case 'band':
      g.push(part(cyl(0.183, 0.183, 0.04, 14, [0, 0.235, 0]), c, CLOTH));
      break;
    case 'helm':
      g.push(
        part(new THREE.SphereGeometry(0.2, 12, 7, 0, 6.3, 0, 1.6).translate(0, 0.19, 0), c, GOLD),
        part(cyl(0.205, 0.205, 0.045, 14, [0, 0.205, 0]), d.trim ?? '#d9a441', GOLD),
        part(box(0.035, 0.14, 0.03, [0, 0.15, 0.2]), c, GOLD),
        part(new THREE.ConeGeometry(0.035, 0.16, 6).translate(0, 0.45, 0), d.trim ?? '#d9a441', GOLD),
      );
      break;
    case 'beret':
      g.push(
        part(ball(0.23, [0.05, 0.3, -0.02], [1, 0.36, 1], 12, 7).rotateZ(-0.12), c, CLOTH),
        part(new THREE.ConeGeometry(0.03, 0.34, 5).rotateX(-0.9).rotateZ(-0.5).translate(0.2, 0.42, -0.1), d.trim ?? '#e8dcc0', CLOTH),
      );
      break;
    case 'chef':
      g.push(
        part(cyl(0.17, 0.18, 0.13, 12, [0, 0.3, 0]), '#efe6d4', CLOTH),
        part(ball(0.21, [0, 0.41, 0], [1, 0.55, 1], 10, 7), '#f4ecdc', CLOTH),
      );
      break;
    case 'flowers':
      for (let i = 0; i < 9; i++)
        g.push(
          part(
            ball(0.042, [Math.cos(i * 0.7) * 0.175, 0.265 + Math.sin(i * 0.7) * -0.02, Math.sin(i * 0.7) * 0.175]),
            ['#e85a7a', '#f0e0c0', '#e8b040'][i % 3],
          ),
        );
      break;
    case 'top':
      g.push(
        brim(0.29),
        part(cyl(0.19, 0.16, 0.28, 12, [0, 0.39, -0.01]), c, CLOTH),
        part(cyl(0.168, 0.172, 0.05, 12, [0, 0.28, -0.01]), d.trim ?? '#a83a3a', CLOTH),
      );
      break;
  }
  return g;
}

/** Held in the right hand: origin at the grip, +y along the shaft, +z away from the palm. */
function item(k: Item | undefined): G[] {
  switch (k) {
    case 'hammer':
      return [part(box(0.045, 0.46, 0.045, [0, 0.12, 0]), '#7a5230', PLANK), part(box(0.13, 0.13, 0.26, [0, 0.36, 0]), '#8a94a2', IRON)];
    case 'broom':
      return [
        part(cyl(0.018, 0.018, 1.25, 6, [0, 0.05, 0]), '#8a6238', PLANK),
        part(new THREE.ConeGeometry(0.15, 0.36, 9).translate(0, -0.7, 0), '#c8a050', HIDE),
        part(torus(0.055, 0.02, [0, 0, 0], 8).rotateX(1.57).translate(0, -0.56, 0), '#a83a3a'),
      ];
    case 'basket':
      return [
        part(cyl(0.18, 0.13, 0.17, 10, [0, -0.3, 0]), '#a8804a', CLOTH),
        part(torus(0.17, 0.015, [0, -0.2, 0], 12), '#7a5a30'),
        ...[0, 1, 2, 3, 4].map((i) =>
          part(ball(0.065, [Math.cos(i * 1.3) * 0.09, -0.2, Math.sin(i * 1.3) * 0.09]), ['#d8402f', '#8ab83a', '#e8a030'][i % 3]),
        ),
      ];
    case 'mug':
      return [
        part(cyl(0.065, 0.058, 0.14, 9, [0, 0.02, 0.05]), '#b07a3a', PLANK),
        part(ball(0.066, [0, 0.1, 0.05], [1, 0.55, 1]), '#fff2d0', { emis: 0.15 }),
      ];
    case 'book':
      return [part(box(0.32, 0.03, 0.23, [0.09, 0, 0.06]), '#7a2a3a'), part(box(0.28, 0.035, 0.2, [0.09, 0.012, 0.06]), '#f0e4c8')];
    case 'lute':
      return [
        part(ball(0.19, [-0.3, -0.03, 0.05], [1.15, 0.95, 0.5], 12, 8), '#b8702a', PLANK),
        part(cyl(0.05, 0.05, 0.03, 9, [0, 0, 0]).rotateX(1.57).translate(-0.3, -0.03, 0.14), '#2a1a10'),
        part(box(0.5, 0.05, 0.035, [0.05, 0.02, 0.07]), '#5a3a20', PLANK),
        part(box(0.09, 0.07, 0.1, [0.32, 0.02, 0.05]), '#3a2614'),
      ];
    case 'staff':
      return [
        part(cyl(0.022, 0.032, 1.55, 6, [0, 0.05, 0]), '#6b4a2a', PLANK),
        part(torus(0.1, 0.022, [0, 0.9, 0], 12), '#d9a441', GOLD),
        part(new THREE.OctahedronGeometry(0.08).scale(0.8, 1.3, 0.8).translate(0, 0.9, 0), '#8ae0ff', { emis: 2, flat: true }),
      ];
    case 'spear':
      return [
        part(cyl(0.02, 0.02, 2.1, 6, [0, 0.25, 0]), '#6b4a2a', PLANK),
        part(new THREE.ConeGeometry(0.06, 0.3, 4).scale(1, 1, 0.4).translate(0, 1.45, 0), '#c9d6e6', GOLD),
        ...[0, 1, 2].map((i) => part(box(0.02, 0.15, 0.13, [0.02, 1.12 - i * 0.13, -0.07]), i % 2 ? '#d9a441' : '#a8323a', CLOTH)),
      ];
    case 'lantern':
      return [
        part(torus(0.06, 0.012, [0, -0.05, 0], 8), '#2b2e36'),
        part(box(0.15, 0.2, 0.15, [0, -0.22, 0]), '#ffc46a', { pat: PAT.WINDOW, emis: 2.4 }),
        part(new THREE.ConeGeometry(0.13, 0.1, 4).rotateY(0.785).translate(0, -0.08, 0), '#2b2e36', IRON),
        part(box(0.17, 0.03, 0.17, [0, -0.33, 0]), '#2b2e36', IRON),
      ];
    case 'bread':
      return [
        part(cyl(0.05, 0.05, 0.5, 7, [0, 0.12, 0.05]), '#d89a4a', HIDE),
        part(cyl(0.05, 0.05, 0.46, 7, [0.07, 0.1, 0]), '#c8863a', HIDE),
      ];
    case 'rod':
      return [
        part(cyl(0.008, 0.02, 1.9, 5, [0, 0.8, 0]), '#8a6238'),
        part(box(0.006, 1.5, 0.006, [0, 1.0, 0.0]).translate(0, 0, 0.0), '#e8e0d0'),
      ];
    case 'sword':
      return [part(box(0.055, 0.68, 0.03, [0, 0.4, 0]), '#b08a54', PLANK), part(box(0.22, 0.045, 0.05, [0, 0.07, 0]), '#7a5230', PLANK)];
    case 'bucket':
      return [
        part(cyl(0.14, 0.11, 0.2, 10, [0, -0.3, 0]), '#8a6238', PLANK),
        part(cyl(0.143, 0.143, 0.03, 10, [0, -0.24, 0]), '#3a3e48', IRON),
        part(torus(0.13, 0.01, [0, -0.18, 0], 10), '#3a3e48'),
      ];
    case 'tray':
      return [
        part(cyl(0.22, 0.2, 0.025, 12, [0.05, 0.06, 0.08]), '#b8b0a8', { metal: 0.6 }),
        ...[0, 1, 2].map((i) =>
          part(cyl(0.05, 0.045, 0.12, 8, [0.05 + Math.cos(i * 2.1) * 0.11, 0.13, 0.08 + Math.sin(i * 2.1) * 0.11]), '#b07a3a', PLANK),
        ),
      ];
    case 'flask':
      return [
        part(ball(0.085, [0, 0.05, 0.05]), '#5ad07a', { emis: 0.9 }),
        part(cyl(0.025, 0.025, 0.12, 6, [0, 0.15, 0.05]), '#d8f0e8', { metal: 0.5 }),
      ];
    case 'cloth':
      return [hang(part(box(0.4, 0.34, 0.03, [0.16, -0.14, 0.08]), '#c85a7a', CLOTH), 0, 0.8)];
    case 'crate':
      return [
        part(box(0.42, 0.3, 0.34, [0.24, 0.05, 0.16]), '#8a6238', PLANK),
        ...[0, 1, 2, 3].map((i) => part(ball(0.075, [0.12 + i * 0.08, 0.22, 0.12 + (i % 2) * 0.1]), i % 2 ? '#d8402f' : '#e8a030')),
      ];
  }
  return [];
}

function bones(d: Dress): Bone[] {
  const skin = d.skin ?? '#e0a883',
    trim = d.trim ?? '#d9a441',
    pants = d.pants ?? '#4a4038',
    boots = d.boots ?? '#3a2a20',
    b = 1 + (d.belly ?? 0),
    lathe = (p: [number, number][], n = 12) =>
      new THREE.LatheGeometry(
        p.map(([x, y]) => new THREE.Vector2(x, y)),
        n,
      ),
    C: PartOpts = CLOTH;
  const hips: G[] = [
    part(cyl(0.165 * b, 0.15 * b, 0.17, 12, [0, 0, 0]), d.skirt ?? pants, C),
    part(cyl(0.175 * b, 0.175 * b, 0.055, 12, [0, 0.09, 0]), '#4a2e1c'),
    part(box(0.07, 0.07, 0.03, [0, 0.09, 0.175 * b]), trim, GOLD),
  ];
  if (d.skirt) {
    hips.push(
      part(
        lathe(
          [
            [0.17 * b, 0.06],
            [0.2 * b, -0.14],
            [0.27 * b, -0.45],
            [0.34 * b, -0.76],
          ],
          14,
        ),
        d.skirt,
        { ...C, wind: 0.08 },
      ),
    );
    hips.push(
      part(
        lathe(
          [
            [0.328 * b, -0.69],
            [0.345 * b, -0.77],
          ],
          14,
        ),
        trim,
        { ...C, wind: 0.08 },
      ),
    );
  } else
    hips.push(
      part(
        lathe(
          [
            [0.175 * b, 0.07],
            [0.205 * b, -0.17],
          ],
          12,
        ),
        d.top,
        C,
      ),
    );
  if (d.apron)
    hips.push(
      part(box(0.27, 0.52, 0.025, [0, -0.17, 0.235 * b], [-0.13, 0, 0]), d.apron, C),
      part(box(0.12, 0.1, 0.03, [0.03, -0.12, 0.25 * b], [-0.13, 0, 0]), dark(d.apron, 0.85), C),
    );
  if (d.sash) hips.push(part(box(0.09, 0.4, 0.03, [0.13, -0.12, 0.17 * b], [-0.1, 0, 0]), d.sash, { ...C, wind: 0.2 }));
  const torso: G[] = [
    part(
      lathe([
        [0.155 * b, 0],
        [0.19 * b, 0.13],
        [0.2, 0.3],
        [0.185, 0.42],
        [0.08, 0.5],
      ]),
      d.armor ?? d.top,
      d.armor ? { metal: 0.9 } : C,
    ),
    part(torus(0.085, 0.032, [0, 0, 0], 12).rotateX(1.57).translate(0, 0.49, 0.005), trim, C),
  ];
  if (!d.armor) torso.push(part(box(0.055, 0.34, 0.02, [0, 0.28, 0.185], [-0.04, 0, 0]), trim, C));
  else
    torso.push(
      part(box(0.2, 0.3, 0.03, [0, 0.24, 0.18]), d.top, C),
      part(new THREE.OctahedronGeometry(0.05).translate(0, 0.28, 0.205), '#ffd98a', { emis: 0.9 }),
    );
  if (d.apron)
    torso.push(
      part(box(0.22, 0.26, 0.025, [0, 0.2, 0.2 * Math.max(1, b * 0.97)]), d.apron, C),
      ...[-1, 1].map((s) => part(box(0.035, 0.24, 0.02, [s * 0.09, 0.4, 0.17], [-0.35, 0, 0]), d.apron!, C)),
    );
  if (d.cape)
    for (let i = 0; i < 6; i++)
      torso.push(
        hang(part(box(0.38 + i * 0.045, 0.17, 0.035, [0, 0.38 - i * 0.16, -0.19 - i * 0.022], [0.12, 0, 0]), d.cape, C), 0.4, 0.35),
      );
  const arm = (s: number): [G[], G[]] => [
    [
      part(ball(0.085, [0, -0.01, 0], [1, 1, 1], 9, 7), d.armor ? trim : d.top, d.armor ? { metal: 0.9 } : C),
      part(cyl(0.07, 0.06, 0.26, 8, [0, -0.14, 0]), d.top, C),
    ],
    [
      part(cyl(0.06, 0.07, 0.12, 8, [0, -0.05, 0]), d.skirt && d.hat === 'witch' ? d.top : d.top, C),
      part(cyl(0.045, 0.04, 0.2, 8, [0, -0.14, 0]), skin),
      part(torus(0.066, 0.016, [0, 0, 0], 9).rotateX(1.57).translate(0, -0.11, 0), trim, C),
      part(ball(0.056, [0, -0.27, 0.01 * s]), skin),
    ],
  ];
  const leg = (): [G[], G[]] => [
    // a skirt hides everything above the boots
    d.skirt ? [] : [part(cyl(0.082, 0.07, 0.4, 8, [0, -0.19, 0]), pants, C)],
    [
      ...(d.skirt ? [] : [part(cyl(0.068, 0.06, 0.2, 8, [0, -0.09, 0]), pants, C)]),
      part(cyl(0.075, 0.068, 0.24, 8, [0, -0.26, 0]), boots, HIDE),
      part(torus(0.076, 0.016, [0, 0, 0], 9).rotateX(1.57).translate(0, -0.15, 0), dark(boots, 0.7)),
      part(ball(0.08, [0, -0.37, 0.045], [0.9, 0.62, 1.55]), boots, HIDE),
    ],
  ];
  const [ur, fr] = arm(-1),
    [ul, fl] = arm(1),
    [tr, sr] = leg(),
    [tl, sl] = leg();
  return pad([
    ['hips', null, 0, 0.84, 0, hips],
    ['torso', 'hips', 0, 0.09, 0, torso],
    ['head', 'torso', 0, 0.53, 0.01, head(d)],
    ['uaR', 'torso', -0.235, 0.41, 0, ur],
    ['faR', 'uaR', 0, -0.26, 0, fr],
    ['uaL', 'torso', 0.235, 0.41, 0, ul],
    ['faL', 'uaL', 0, -0.26, 0, fl],
    ['thR', 'hips', -0.095, -0.04, 0, tr],
    ['shR', 'thR', 0, -0.38, 0, sr],
    ['thL', 'hips', 0.095, -0.04, 0, tl],
    ['shL', 'thL', 0, -0.38, 0, sl],
    ['item', 'faR', 0, -0.27, 0.03, item(d.item)],
  ]);
}

/** One townsperson: a small skeleton, a job and somewhere to look. */
export class Person {
  rig: Rig;
  pos = V();
  vel = V();
  face = 0;
  /** Where they face when nobody is near. */
  rest = 0;
  act: Act = 'idle';
  t = Math.random() * 20;
  look = 0;
  /** Beats per second for repeated work, and a flag raised on each stroke. */
  beat = 0;
  struck = false;
  private phase = Math.random();
  private mv = 0;
  private lk = 0;
  private stroke = 0;
  constructor(readonly d: Dress) {
    this.rig = new Rig(bones(d));
    this.rig.mesh.scale.setScalar(d.size ?? 1);
  }
  place(x: number, y: number, z: number, face: number) {
    this.pos.set(x, y, z);
    this.face = this.rest = face;
    return this;
  }
  /** Timing only, for people outside the picture. */
  skip(dt: number) {
    this.t += dt;
  }
  update(dt: number) {
    const b = this.rig.b,
      sp = Math.hypot(this.vel.x, this.vel.z);
    this.t += dt;
    this.mv += (Math.min(1, sp / 1.1) - this.mv) * damp(10, dt);
    this.lk += (this.look - this.lk) * damp(7, dt);
    this.phase = (this.phase + (sp * dt) / (1.25 * (this.d.size ?? 1))) % 1;
    this.rig.zero();
    const t = this.t,
      w = this.phase * 6.283,
      s = Math.sin(w),
      m = this.mv,
      br = Math.sin(t * 1.9);
    // breathing and weight shifting, or a walk
    b.hips.position.y += br * 0.004 - (1 - Math.abs(Math.cos(w))) * 0.03 * m;
    b.hips.position.x += Math.sin(t * 0.6) * 0.02 * (1 - m);
    b.hips.rotation.y = s * 0.12 * m;
    b.torso.rotation.set(0.04 + 0.07 * m + br * 0.012, -s * 0.18 * m, Math.sin(t * 0.6) * 0.02 * (1 - m));
    b.head.rotation.set(
      -0.04 * m + Math.sin(t * 0.43) * 0.05,
      this.lk + Math.sin(t * 0.31) * 0.22 * (1 - m) * (1 - Math.min(1, Math.abs(this.lk) * 3)),
      0,
    );
    b.uaR.rotation.set(-s * 0.6 * m + 0.04, 0, -0.1);
    b.uaL.rotation.set(s * 0.6 * m + 0.04, 0, 0.1);
    b.faR.rotation.x = -0.18 - 0.3 * m;
    b.faL.rotation.x = -0.18 - 0.3 * m;
    b.thR.rotation.x = s * 0.62 * m;
    b.thL.rotation.x = -s * 0.62 * m;
    b.shR.rotation.x = Math.max(0, Math.cos(w)) * 0.95 * m;
    b.shL.rotation.x = Math.max(0, -Math.cos(w)) * 0.95 * m;
    const it = this.d.item;
    if (it === 'basket' || it === 'bucket' || it === 'lantern') {
      b.uaR.rotation.x = -0.35 + s * 0.08 * m;
      b.faR.rotation.x = -0.75;
      b.item.rotation.x = 1.1 - s * 0.12 * m;
    } else if (it === 'staff' || it === 'spear') {
      b.uaR.rotation.set(-0.5 + s * 0.05 * m, 0, -0.22);
      b.faR.rotation.x = -0.85;
      b.item.rotation.x = 1.35;
    } else if (it === 'crate') {
      for (const a of ['R', 'L']) {
        b['ua' + a].rotation.x = -0.45;
        b['fa' + a].rotation.x = -1.05;
      }
      b.item.rotation.x = 1.5;
    } else if (it === 'tray') {
      b.uaR.rotation.x = -0.6;
      b.faR.rotation.x = -1.5;
      b.item.rotation.x = 2.1;
    } else if (it === 'bread') {
      b.uaR.rotation.x = -0.2;
      b.faR.rotation.x = -1.5;
      b.item.rotation.x = 1.4;
    }
    this.struck = false;
    if (m < 0.5) this.job(b, t);
    const M = this.rig.mesh;
    M.position.copy(this.pos);
    M.rotation.y = this.face;
    this.rig.pose();
  }
  private job(b: Record<string, THREE.Object3D>, t: number) {
    const sit = () => {
      b.hips.position.y -= 0.36;
      for (const a of ['R', 'L']) {
        b['th' + a].rotation.x = -1.42;
        b['sh' + a].rotation.x = 1.38;
      }
    };
    switch (this.act) {
      case 'talk': {
        const k = Math.max(0, Math.sin(t * 0.7)) ** 0.5;
        b.uaR.rotation.set(-0.45 * k + Math.sin(t * 5) * 0.12 * k, 0, -0.25 * k);
        b.faR.rotation.x = -0.3 - 1.1 * k + Math.sin(t * 6.3) * 0.25 * k;
        b.uaL.rotation.x = -0.2 * k;
        b.faL.rotation.x = -0.3 - 0.7 * k + Math.cos(t * 5.1) * 0.2 * k;
        b.head.rotation.x += Math.sin(t * 6) * 0.05 * k;
        break;
      }
      case 'hammer': {
        // slow lift, quick fall, a short bounce
        const u = (t * 0.95) % 1,
          k =
            u < 0.55 ? Math.sin((u / 0.55) * 1.571) : u < 0.68 ? 1 - ((u - 0.55) / 0.13) ** 2 : Math.sin(((u - 0.68) / 0.32) * 3.14) * 0.14;
        if (u >= 0.68 && this.stroke < 0.68) this.struck = true;
        this.stroke = u;
        b.torso.rotation.x = 0.34 - 0.3 * k;
        b.torso.rotation.y = 0.16 * k;
        b.uaR.rotation.set(-0.6 - 1.75 * k, 0, -0.12);
        b.faR.rotation.x = -0.45 - 0.9 * k;
        b.item.rotation.x = 1.55 - 0.5 * k;
        b.uaL.rotation.x = -0.75;
        b.faL.rotation.x = -0.55;
        b.head.rotation.set(0.28 - 0.15 * k, this.lk, 0);
        break;
      }
      case 'sweep': {
        const k = Math.sin(t * 2.4);
        b.torso.rotation.set(0.25, k * 0.42, 0);
        b.uaR.rotation.set(-0.75, 0, 0.1);
        b.faR.rotation.x = -0.7;
        b.uaL.rotation.set(-1.0, 0, -0.35);
        b.faL.rotation.x = -0.75;
        b.item.rotation.x = 1.2;
        b.item.rotation.z = -0.25;
        break;
      }
      case 'sit':
      case 'drink':
      case 'feed': {
        sit();
        b.uaR.rotation.x = -0.5;
        b.faR.rotation.x = -0.9;
        b.uaL.rotation.x = -0.45;
        b.faL.rotation.x = -0.85;
        b.item.rotation.x = 1.4;
        const u = (t * 0.16) % 1,
          k = u > 0.72 ? Math.sin(((u - 0.72) / 0.28) * 3.14) : 0;
        if (this.act === 'drink') {
          b.uaR.rotation.x = -0.5 - 0.75 * k;
          b.faR.rotation.x = -0.9 - 1.2 * k;
          b.head.rotation.x -= 0.32 * k;
          b.torso.rotation.x -= 0.08 * k;
          b.uaL.rotation.x += Math.sin(t * 3.1) * 0.1 * (1 - k);
        }
        if (this.act === 'feed') {
          b.uaR.rotation.x = -0.5 - 0.7 * k;
          b.faR.rotation.x = -0.9 + 0.7 * k;
          b.head.rotation.x += 0.2;
        }
        break;
      }
      case 'lute': {
        const k = Math.sin(t * 9);
        b.torso.rotation.z = Math.sin(t * 2.25) * 0.09;
        b.hips.position.y -= Math.abs(Math.sin(t * 2.25)) * 0.025;
        b.uaR.rotation.set(-0.55, 0, 0.12);
        b.faR.rotation.set(-1.25 + k * 0.16, 0, 0.75);
        b.item.rotation.set(1.6, 0.0, -0.75);
        b.item.position.x += 0.18;
        b.uaL.rotation.set(-0.75, 0, 0.35);
        b.faL.rotation.set(-1.15, 0, -0.25 + Math.floor((t * 1.1) % 4) * 0.12);
        b.head.rotation.z = Math.sin(t * 2.25) * 0.12;
        break;
      }
      case 'dance': {
        const k = Math.sin(t * 4.5);
        b.hips.position.y += Math.abs(k) * 0.06;
        b.hips.rotation.y = Math.sin(t * 2.25) * 0.5;
        b.torso.rotation.z = k * 0.12;
        b.uaR.rotation.set(-0.4, 0, -1.4 - k * 0.5);
        b.uaL.rotation.set(-0.4, 0, 1.4 - k * 0.5);
        b.faR.rotation.x = b.faL.rotation.x = -0.9;
        b.thR.rotation.x = -Math.max(0, k) * 0.7;
        b.shR.rotation.x = Math.max(0, k) * 0.9;
        b.thL.rotation.x = -Math.max(0, -k) * 0.7;
        b.shL.rotation.x = Math.max(0, -k) * 0.9;
        break;
      }
      case 'spar': {
        const u = (t * 0.8) % 1,
          k = u < 0.45 ? (u / 0.45) ** 2 : u < 0.6 ? 1 - (u - 0.45) / 0.15 : 0;
        if (u >= 0.58 && this.stroke < 0.58) this.struck = true;
        this.stroke = u;
        b.hips.position.z += (u > 0.45 && u < 0.85 ? Math.sin(((u - 0.45) / 0.4) * 3.14) : 0) * 0.2;
        b.hips.position.y -= 0.06;
        b.thR.rotation.x = 0.4;
        b.shR.rotation.x = 0.35;
        b.thL.rotation.x = -0.5;
        b.shL.rotation.x = 0.45;
        b.torso.rotation.set(0.12, 0.5 * k - 0.3, 0);
        b.uaR.rotation.set(-1.15 - 1.3 * k, 0, -0.2);
        b.faR.rotation.x = -0.5 - 0.6 * k;
        b.item.rotation.x = 1.25 - 0.9 * k;
        b.uaL.rotation.x = -0.6;
        b.faL.rotation.x = -1.0;
        break;
      }
      case 'fish':
        sit();
        b.uaR.rotation.x = -0.7 + Math.sin(t * 0.9) * 0.04;
        b.faR.rotation.x = -0.6;
        b.uaL.rotation.set(-0.75, 0, -0.35);
        b.faL.rotation.x = -0.65;
        b.item.rotation.x = 2.25 + Math.sin(t * 0.9) * 0.05 + (Math.sin(t * 0.5) > 0.97 ? -0.25 : 0);
        break;
      case 'work': {
        b.torso.rotation.x = 0.2;
        b.head.rotation.x += 0.18;
        b.uaR.rotation.x = -0.75 + Math.sin(t * 4.2) * 0.14;
        b.faR.rotation.x = -0.85 + Math.cos(t * 4.2) * 0.2;
        b.uaL.rotation.x = -0.72 + Math.cos(t * 3.4) * 0.12;
        b.faL.rotation.x = -0.9 + Math.sin(t * 3.4) * 0.2;
        break;
      }
      case 'cast': {
        const k = 0.5 + 0.5 * Math.sin(t * 1.2);
        b.uaL.rotation.set(-1.1 - k * 0.3, 0, 0.35);
        b.faL.rotation.x = -0.9 + k * 0.3;
        b.head.rotation.x += 0.08;
        break;
      }
      case 'read':
        b.uaR.rotation.set(-0.55, 0, 0.18);
        b.faR.rotation.x = -1.15;
        b.item.rotation.x = 1.25;
        b.uaL.rotation.set(-0.55, 0, -0.18);
        b.faL.rotation.x = -1.15 + (Math.sin(t * 0.8) > 0.95 ? 0.3 : 0);
        b.head.rotation.x = 0.32 - (Math.abs(this.lk) > 0.05 ? 0.3 : 0);
        break;
      case 'hang': {
        const k = Math.sin(t * 0.9) * 0.5 + 0.5;
        b.uaR.rotation.set(-1.2 - k * 1.3, 0, -0.1);
        b.uaL.rotation.set(-1.2 - k * 1.3, 0, 0.1);
        b.faR.rotation.x = b.faL.rotation.x = -0.4;
        b.torso.rotation.x = 0.35 - k * 0.4;
        break;
      }
    }
  }
}

// ------------------------------------------------------------------ animals
export type Beast = 'cat' | 'dog' | 'horse' | 'hen' | 'duck' | 'dove';
const bird = (k: Beast, c: string): Bone[] => {
  const s = k === 'dove' ? 0.75 : 1,
    duck = k === 'duck',
    top = duck ? 0.12 : 0.24 * s;
  return pad([
    [
      'body',
      null,
      0,
      top,
      0,
      [
        part(ball(0.13 * s, [0, 0, 0], [0.85, 0.85, 1.35], 10, 7), c, HIDE),
        part(new THREE.ConeGeometry(0.075 * s, 0.2 * s, 5).rotateX(-1.1).translate(0, 0.05 * s, -0.2 * s), dark(c, 0.8), HIDE),
      ],
    ],
    [
      'head',
      'body',
      0,
      0.08 * s,
      0.12 * s,
      [
        part(cyl(0.04 * s, 0.065 * s, 0.13 * s, 7, [0, 0.04 * s, 0]), duck ? '#2f6a4a' : c, HIDE),
        part(ball(0.068 * s, [0, 0.13 * s, 0.02 * s]), duck ? '#2f6a4a' : c, HIDE),
        part(
          duck
            ? box(0.055, 0.025, 0.1, [0, 0.115, 0.1])
            : new THREE.ConeGeometry(0.024 * s, 0.07 * s, 4).rotateX(1.57).translate(0, 0.125 * s, 0.1 * s),
          '#e8a030',
        ),
        ...[-1, 1].map((e) => part(box(0.014, 0.02, 0.02, [e * 0.058 * s, 0.145 * s, 0.045 * s]), '#15121a')),
        ...(k === 'hen' ? [part(box(0.02, 0.07, 0.09, [0, 0.21, 0.02]), '#d83a2f'), part(ball(0.025, [0, 0.07, 0.08]), '#d83a2f')] : []),
      ],
    ],
    ['wR', 'body', -0.095 * s, 0.03 * s, 0, [part(box(0.03 * s, 0.11 * s, 0.24 * s, [0, -0.02 * s, -0.02 * s]), dark(c, 0.86), HIDE)]],
    ['wL', 'body', 0.095 * s, 0.03 * s, 0, [part(box(0.03 * s, 0.11 * s, 0.24 * s, [0, -0.02 * s, -0.02 * s]), dark(c, 0.86), HIDE)]],
    ...([-1, 1].map((e) => [
      e < 0 ? 'lR' : 'lL',
      'body',
      e * 0.045 * s,
      -0.08 * s,
      0,
      duck
        ? []
        : [
            part(cyl(0.011, 0.011, 0.15 * s, 4, [0, -0.08 * s, 0]), '#e8a030'),
            part(box(0.05 * s, 0.012, 0.075 * s, [0, -0.15 * s, 0.02]), '#e8a030'),
          ],
    ]) as Bone[]),
  ]);
};
const fourLegs = (k: Beast, c: string): Bone[] => {
  const S = { cat: 0.42, dog: 0.62, horse: 1.75 }[k as 'cat'],
    horse = k === 'horse',
    l = (horse ? 0.52 : 0.42) * S,
    r = (horse ? 0.17 : 0.15) * S,
    belly = k === 'cat' ? '#e8dcc8' : dark(c, 1.25),
    leg = () => [
      part(cyl(0.065 * S, 0.045 * S, l * 0.6, 7, [0, -l * 0.28, 0]), c, HIDE),
      part(cyl(0.042 * S, 0.036 * S, l * 0.5, 7, [0, -l * 0.74, 0]), horse ? dark(c, 0.8) : c, HIDE),
      part(ball(0.055 * S, [0, -l * 0.97, 0.01 * S], [1, 0.7, 1.25]), horse ? '#2a2020' : belly, HIDE),
    ],
    hz = 0.3 * S;
  const headG: G[] = horse
    ? [
        part(ball(0.11 * S, [0, 0.02 * S, 0.05 * S], [0.8, 1, 1.2]), c, HIDE),
        part(
          cyl(0.065 * S, 0.085 * S, 0.2 * S, 8, [0, 0, 0])
            .rotateX(1.95)
            .translate(0, -0.05 * S, 0.17 * S),
          c,
          HIDE,
        ),
        part(ball(0.066 * S, [0, -0.1 * S, 0.26 * S]), dark(c, 0.7), HIDE),
        ...[-1, 1].flatMap((e) => [
          part(new THREE.ConeGeometry(0.028 * S, 0.09 * S, 4).translate(e * 0.05 * S, 0.14 * S, 0), c),
          part(box(0.015 * S, 0.025 * S, 0.025 * S, [e * 0.088 * S, 0.03 * S, 0.12 * S]), '#15121a'),
        ]),
        part(
          torus(0.078 * S, 0.01 * S, [0, 0, 0])
            .rotateX(0.35)
            .translate(0, -0.06 * S, 0.19 * S),
          '#8a3a2a',
        ),
      ]
    : [
        part(ball(0.135 * S, [0, 0.03 * S, 0.05 * S], [1, 0.92, 1]), c, HIDE),
        part(ball(0.07 * S, [0, -0.01 * S, 0.17 * S], [1, 0.8, k === 'dog' ? 1.6 : 0.8]), belly, HIDE),
        part(ball(0.024 * S, [0, 0.02 * S, (k === 'dog' ? 0.28 : 0.22) * S]), '#1a1418'),
        ...[-1, 1].flatMap((e) => [
          part(
            k === 'dog'
              ? ball(0.06 * S, [e * 0.12 * S, 0.06 * S, 0.02 * S], [0.5, 1.5, 0.9])
              : new THREE.ConeGeometry(0.05 * S, 0.1 * S, 4).translate(e * 0.08 * S, 0.17 * S, 0.03 * S),
            dark(c, 0.8),
            HIDE,
          ),
          part(
            box(0.03 * S, 0.035 * S, 0.02 * S, [e * 0.055 * S, 0.06 * S, 0.165 * S]),
            k === 'cat' ? '#8af05a' : '#15121a',
            k === 'cat' ? { emis: 0.7 } : {},
          ),
        ]),
        part(
          torus(0.1 * S, 0.018 * S, [0, 0, 0])
            .rotateX(0.9)
            .translate(0, -0.05 * S, -0.03 * S),
          '#c83a3a',
        ),
      ];
  const body: G[] = [
    part(ball(r, [0, 0, 0], [0.92, 1, 2.35], 12, 9), c, HIDE),
    part(ball(r * 0.9, [0, -r * 0.16, 0], [0.85, 0.9, 2.1], 10, 7), belly, HIDE),
  ];
  if (horse)
    body.push(
      part(
        cyl(r * 1.08, r * 1.08, 0.36, 12, [0, 0, 0])
          .scale(0.92, 1, 1)
          .rotateX(1.57)
          .translate(0, 0.02, -0.02),
        '#a83a4a',
        CLOTH,
      ),
      part(torus(r * 1.05, 0.035, [0, 0, r * 1.25], 14), '#4a2e1c'),
    );
  return pad([
    ['body', null, 0, l + r * 0.55, 0, body],
    [
      'neck',
      'body',
      0,
      r * 0.45,
      hz * 0.95,
      horse
        ? [
            part(cyl(0.085 * S, 0.14 * S, 0.36 * S, 9, [0, 0.14 * S, 0]), c, HIDE),
            ...[0, 1, 2, 3, 4].map((i) =>
              part(box(0.035 * S, 0.11 * S, 0.08 * S, [0, (0.0 + i * 0.075) * S, -0.115 * S + i * 0.006]), '#3a2620', HIDE),
            ),
          ]
        : [part(cyl(0.085 * S, 0.11 * S, 0.12 * S, 8, [0, 0.03 * S, 0]), c, HIDE)],
    ],
    ['head', 'neck', 0, (horse ? 0.34 : 0.12) * S, 0.02 * S, headG],
    ['l0', 'body', -r * 0.55, -r * 0.4, hz * 0.8, leg()],
    ['l1', 'body', r * 0.55, -r * 0.4, hz * 0.8, leg()],
    ['l2', 'body', -r * 0.55, -r * 0.4, -hz * 0.85, leg()],
    ['l3', 'body', r * 0.55, -r * 0.4, -hz * 0.85, leg()],
    [
      't0',
      'body',
      0,
      r * 0.4,
      -hz * 1.08,
      [part(cyl(0.035 * S, horse ? 0.06 * S : 0.04 * S, 0.24 * S, 6, [0, -0.11 * S, 0]), horse ? '#3a2620' : c, HIDE)],
    ],
    [
      't1',
      't0',
      0,
      -0.22 * S,
      0,
      [
        part(
          new THREE.ConeGeometry((horse ? 0.075 : 0.04) * S, 0.26 * S, 6).rotateX(Math.PI).translate(0, -0.1 * S, 0),
          horse ? '#3a2620' : belly,
          HIDE,
        ),
      ],
    ],
  ]);
};
export class Animal {
  rig: Rig;
  pos = V();
  vel = V();
  face = Math.random() * 6;
  t = Math.random() * 20;
  y = 0;
  mode: 'free' | 'nap' | 'fly' | 'swim' = 'free';
  wait = Math.random() * 3;
  goal = V();
  home = V();
  private ph = 0;
  constructor(
    readonly kind: Beast,
    col: string,
    size = 1,
  ) {
    this.rig = new Rig(kind === 'hen' || kind === 'duck' || kind === 'dove' ? bird(kind, col) : fourLegs(kind, col));
    this.rig.mesh.scale.setScalar(size);
  }
  /** Head for the goal, turning on the way. Returns true on arrival. */
  go(dt: number, v: number, turn = 6) {
    const dx = this.goal.x - this.pos.x,
      dz = this.goal.z - this.pos.z,
      d = Math.hypot(dx, dz);
    if (d < 0.12) {
      this.vel.set(0, 0, 0);
      return true;
    }
    this.face += angDiff(Math.atan2(dx, dz), this.face) * damp(turn, dt);
    const k = Math.min(v, d * 3);
    this.vel.set(Math.sin(this.face) * k, 0, Math.cos(this.face) * k);
    this.pos.addScaledVector(this.vel, dt);
    return false;
  }
  update(dt: number) {
    const b = this.rig.b,
      sp = Math.hypot(this.vel.x, this.vel.z),
      t = (this.t += dt);
    this.rig.zero();
    if (b.wR) {
      this.ph += sp * dt * 14;
      const fly = this.mode === 'fly';
      const peck = this.mode === 'free' && sp < 0.05 ? Math.max(0, Math.sin(t * 1.1)) ** 0.4 * (0.6 + 0.5 * Math.sin(t * 13)) : 0;
      b.head.rotation.x = peck * 1.5;
      b.body.rotation.x = peck * 0.42;
      b.head.position.z += Math.sin(this.ph) * 0.02;
      if (this.kind === 'dove') b.head.rotation.y = Math.sin(t * 1.7) * 0.5 * (1 - Math.min(1, peck));
      b.lR.rotation.x = fly ? 1.2 : Math.sin(this.ph) * 0.6;
      b.lL.rotation.x = fly ? 1.2 : -Math.sin(this.ph) * 0.6;
      const f = fly
        ? 1.35 + Math.sin(t * 34) * 1.1
        : 0.1 + (this.kind === 'hen' && Math.sin(t * 0.7) > 0.96 ? Math.sin(t * 30) * 0.5 + 0.5 : 0);
      b.wR.rotation.z = -f;
      b.wL.rotation.z = f;
      if (this.mode === 'swim') b.body.position.y += Math.sin(t * 2) * 0.012;
    } else {
      this.ph += (sp * dt * 9) / (this.kind === 'horse' ? 2.4 : 1);
      const m = Math.min(1, sp);
      for (let i = 0; i < 4; i++) b['l' + i].rotation.x = Math.sin(this.ph + (i === 0 || i === 3 ? 0 : 3.14)) * 0.65 * m;
      b.t0.rotation.x = this.kind === 'horse' ? 0.35 : this.kind === 'dog' ? 2.2 : 1.7 + Math.sin(t * 0.8) * 0.4;
      b.t0.rotation.z = this.kind === 'dog' ? Math.sin(t * 13) * 0.5 : Math.sin(t * 1.3) * 0.25;
      b.t1.rotation.x = this.kind === 'cat' ? 0.5 + Math.sin(t * 1.7) * 0.5 : 0;
      if (this.kind === 'horse') {
        const eat = Math.max(0, Math.sin(t * 0.23));
        b.neck.rotation.x = 0.75 + eat * 0.9;
        b.head.rotation.x = -0.35 + Math.sin(t * 5) * 0.04 * eat;
        b.head.rotation.y = Math.sin(t * 0.4) * 0.2;
        b.l2.rotation.x = Math.sin(t * 0.19) > 0.6 ? 0.25 : 0;
      } else {
        b.body.position.y += Math.abs(Math.sin(this.ph)) * 0.03 * m;
        b.head.rotation.y = Math.sin(t * 0.6) * 0.4 * (1 - m);
        if (this.mode === 'nap') {
          b.body.position.y -= 0.13;
          b.body.scale.y = 0.92 + Math.sin(t * 1.4) * 0.03;
          b.neck.rotation.x = 0.7;
          b.head.rotation.y = 0.6;
          for (let i = 0; i < 4; i++) b['l' + i].rotation.x = i < 2 ? -1.45 : 1.45;
          b.t0.rotation.set(1.3, 0, 1.1 + Math.sin(t * 0.8) * 0.2);
        }
      }
    }
    const M = this.rig.mesh;
    M.position.set(this.pos.x, this.pos.y + this.y, this.pos.z);
    M.rotation.y = this.face;
    this.rig.pose();
  }
}

/** Slowly turning things: mill sails and the grindstone. */
export function spinner(geo: G[], x: number, y: number, z: number, ry: number) {
  const r = new Rig(pad([['hub', null, 0, 0, 0, [merge(geo)]]]));
  r.mesh.position.set(x, y, z);
  r.mesh.rotation.y = ry;
  return r;
}
