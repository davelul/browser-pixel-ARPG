import * as THREE from 'three';
import { G } from '../engine/globals';
import { solidMat, solidUniforms } from '../engine/materials';
import { damp, merge, part, PAT, rnd, roughen } from '../engine/util';
import { SHAPE, type Fx } from '../fx/fx';
import { castAndReflect } from './kit';
import { BLESSINGS, STONES } from './feats';
import { heightAt } from './terrain';

export type PropKind =
  'lantern' | 'grave' | 'basin' | 'crystal' | 'chest' | 'altar' | 'beacon' | 'fyrfat' | 'krutt' | 'lynstang' | Surprise;
/** Things that belong to the surprises along the way, see feats.ts. */
type Surprise = 'cache' | 'wisp' | 'seal' | 'rune' | 'shrine' | 'soul';
const ST = { pat: PAT.STONE },
  IR = { metal: 0.8 },
  BR = { pat: PAT.PLANK },
  cyl = (a: number, b: number, h: number, n = 14, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open),
  box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z),
  sph = (r: number, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
/** Two meshes per prop: a body, and the part that lights up or moves. */
const MAKE: Record<PropKind, () => [THREE.BufferGeometry, THREE.BufferGeometry]> = {
  lantern: () => [
    merge([
      part(roughen(cyl(0.14, 0.26, 1.15, 10), 0.3, 3, 4).translate(0, 0.55, 0), '#cbbfae', { pat: PAT.FUNGUS }),
      part(cyl(0.3, 0.16, 0.07, 14).translate(0, 0.86, 0), '#9a8fa8'),
      ...[0, 1, 2, 3, 4].map((i) => part(sph(0.08, 7, 5).translate(Math.cos(i * 1.26) * 0.34, 0.06, Math.sin(i * 1.26) * 0.34), '#7a5a8a')),
    ]),
    merge([
      part(new THREE.SphereGeometry(0.62, 20, 9, 0, 6.3, 0, 1.6).scale(1, 0.82, 1).translate(0, 1.05, 0), '#5d7f92', { emis: 0.35 }),
      part(cyl(0.6, 0.28, 0.14, 20).translate(0, 1.02, 0), '#c8f4e8', {
        emis: 0.5,
      }),
      ...[0, 1, 2, 3, 4, 5].map((i) =>
        part(
          sph(0.09, 8, 6)
            .scale(1, 0.5, 1)
            .translate(Math.cos(i * 1.05) * 0.4, 1.36 + (i % 2) * 0.1, Math.sin(i * 1.05) * 0.4),
          '#dffff4',
          { emis: 0.8 },
        ),
      ),
    ]),
  ],
  grave: () => [
    merge([
      part(box(1.7, 0.24, 0.72).translate(0, 0.1, 0), '#7b8494', ST),
      part(roughen(new THREE.BoxGeometry(1.36, 1.9, 0.34, 4, 6, 2), 0.05, 3, 2).translate(0, 1.1, 0), '#8a93a4', ST),
      part(
        cyl(0.68, 0.68, 0.34, 20)
          .rotateX(Math.PI / 2)
          .translate(0, 2.02, 0),
        '#8a93a4',
        ST,
      ),
    ]),
    merge([
      part(box(0.12, 0.8, 0.04).translate(0, 1.5, 0.2), '#9fd0ff', {
        pat: PAT.RUNE,
        emis: 1.3,
      }),
      part(box(0.5, 0.12, 0.04).translate(0, 1.68, 0.2), '#9fd0ff', {
        pat: PAT.RUNE,
        emis: 1.3,
      }),
    ]),
  ],
  basin: () => [
    merge([
      part(cyl(1.08, 0.92, 0.66, 20, true).translate(0, 0.33, 0), '#6b6f7c', {
        pat: PAT.BRICK,
      }),
      part(new THREE.TorusGeometry(1.08, 0.1, 6, 24).rotateX(Math.PI / 2).translate(0, 0.66, 0), '#8a8f9c', ST),
      part(new THREE.TorusGeometry(1.03, 0.05, 5, 24).rotateX(Math.PI / 2).translate(0, 0.3, 0), '#3a3a42', IR),
    ]),
    part(cyl(1.0, 1.0, 0.04, 22).translate(0, 0.56, 0), '#4fc4ff', {
      emis: 0.55,
    }),
  ],
  crystal: () => [
    merge([
      part(roughen(cyl(0.42, 0.62, 0.4, 8), 0.2, 2, 3).translate(0, 0.18, 0), '#2a2538', { pat: PAT.STONE, flat: true }),
      part(new THREE.TorusGeometry(0.4, 0.05, 5, 14).rotateX(Math.PI / 2).translate(0, 0.42, 0), '#c8a04a', IR),
    ]),
    merge([
      part(new THREE.OctahedronGeometry(0.46).scale(0.8, 2.0, 0.8).translate(0, 1.35, 0), '#8f7fd8', { emis: 0.35, flat: true }),
      ...[0, 1, 2].map((i) =>
        part(
          new THREE.OctahedronGeometry(0.16).scale(0.8, 1.9, 0.8).translate(Math.cos(i * 2.1) * 0.42, 0.72, Math.sin(i * 2.1) * 0.42),
          '#a79ae8',
          { emis: 0.35, flat: true },
        ),
      ),
    ]),
  ],
  chest: () => {
    const B = 0.95;
    return [
      merge([
        part(box(B, 0.44, 0.62).translate(0, 0.24, 0), '#6a4426', BR),
        ...[-1, 0, 1].map((i) =>
          part(box(0.1, 0.47, 0.65).translate(i * 0.38, 0.24, 0), '#e8b84a', {
            metal: 1,
            pat: PAT.TRIM,
          }),
        ),
        part(box(B + 0.04, 0.07, 0.66).translate(0, 0.46, 0), '#e8b84a', {
          metal: 1,
          pat: PAT.TRIM,
        }),
        part(box(0.8, 0.05, 0.5).translate(0, 0.43, 0), '#ffd76a', {
          emis: 1.4,
        }),
      ]),
      merge([
        part(
          cyl(0.33, 0.33, B, 14)
            .rotateZ(Math.PI / 2)
            .scale(1, 0.85, 0.96)
            .translate(0, 0, 0.31),
          '#74492a',
          BR,
        ),
        ...[-1, 0, 1].map((i) =>
          part(
            cyl(0.35, 0.35, 0.1, 14)
              .rotateZ(Math.PI / 2)
              .scale(1, 0.85, 0.96)
              .translate(i * 0.38, 0, 0.31),
            '#e8b84a',
            { metal: 1, pat: PAT.TRIM },
          ),
        ),
        part(box(0.18, 0.2, 0.08).translate(0, -0.02, 0.65), '#ffe08a', {
          metal: 1,
        }),
      ]),
    ];
  },
  altar: () => [
    merge([
      part(cyl(0.95, 1.1, 0.2, 8).translate(0, 0.08, 0), '#4a4456', ST),
      part(roughen(cyl(0.4, 0.55, 0.8, 8), 0.15, 3, 8).translate(0, 0.56, 0), '#3a3446', { pat: PAT.STONE, flat: true }),
      part(cyl(0.62, 0.48, 0.16, 8).translate(0, 1.0, 0), '#5a5468', ST),
      ...[0, 1, 2, 3].map((i) =>
        part(
          new THREE.ConeGeometry(0.09, 0.62, 5)
            .rotateX(-0.35)
            .translate(0, 0.45, 0.88)
            .rotateY(i * 1.571 + 0.785),
          '#2e2838',
          { pat: PAT.STONE, flat: true },
        ),
      ),
    ]),
    merge([
      part(new THREE.IcosahedronGeometry(0.24, 1), '#ff4a5a', {
        emis: 1.6,
        flat: true,
      }),
      part(new THREE.TorusGeometry(0.42, 0.025, 5, 20).rotateX(1.2), '#ffb04a', { emis: 1.2 }),
    ]),
  ],
  beacon: () => [
    merge([
      part(cyl(0.95, 1.08, 0.18, 8).translate(0, 0.08, 0), '#77747e', ST),
      part(cyl(0.7, 0.84, 0.2, 8).translate(0, 0.26, 0), '#85828c', ST),
      part(roughen(cyl(0.26, 0.42, 1.25, 8), 0.1, 3, 2).translate(0, 0.95, 0), '#6d6a76', { pat: PAT.STONE, flat: true }),
      part(cyl(0.5, 0.3, 0.16, 8).translate(0, 1.62, 0), '#85828c', ST),
      ...[0, 1, 2, 3].map((i) =>
        part(cyl(0.035, 0.035, 0.95, 5).translate(Math.cos(i * 1.571) * 0.38, 2.12, Math.sin(i * 1.571) * 0.38), '#c79a4a', IR),
      ),
      part(new THREE.TorusGeometry(0.39, 0.035, 5, 16).rotateX(Math.PI / 2).translate(0, 2.1, 0), '#c79a4a', IR),
      part(new THREE.ConeGeometry(0.6, 0.42, 8).translate(0, 2.8, 0), '#4c5668', { pat: PAT.ROOF }),
      part(sph(0.09, 8, 6).translate(0, 3.06, 0), '#e8b84a', IR),
    ]),
    merge([
      part(new THREE.OctahedronGeometry(0.27).scale(0.85, 1.5, 0.85).translate(0, 2.12, 0), '#ffd48a', { emis: 0.25, flat: true }),
      part(new THREE.OctahedronGeometry(0.13).scale(0.8, 1.4, 0.8).translate(0.17, 1.98, 0.08), '#ffd48a', { emis: 0.25, flat: true }),
    ]),
  ],
  // ---- surprises along the way
  cache: () => [
    merge([
      part(roughen(sph(0.62, 14, 8).scale(1, 0.34, 0.85), 0.16, 3, 5), '#5a4028'),
      ...[0, 1, 2, 3, 4].map((i) =>
        part(
          roughen(sph(0.12 + (i % 3) * 0.04, 8, 6), 0.2, 3, i).translate(Math.cos(i * 1.257) * 0.6, 0.04, Math.sin(i * 1.257) * 0.5),
          i % 2 ? '#8a8378' : '#6e6a64',
          ST,
        ),
      ),
      part(cyl(0.035, 0.045, 0.62, 6).rotateZ(0.22).translate(0.1, 0.42, 0), '#7a5a34', BR),
      part(cyl(0.03, 0.035, 0.4, 6).rotateZ(1.75).translate(0.14, 0.5, 0), '#8a683c', BR),
    ]),
    merge([
      part(new THREE.OctahedronGeometry(0.09).scale(0.8, 1.2, 0.8).translate(-0.2, 0.2, 0.22), '#ffd86a', { emis: 1.2, flat: true }),
      part(cyl(0.08, 0.08, 0.025, 10).rotateX(1.1).translate(0.22, 0.17, 0.3), '#ffc93a', { emis: 0.7, metal: 1 }),
    ]),
  ],
  wisp: () => [
    merge([part(sph(0.1, 10, 8), '#ffffff', { emis: 1.6 })]),
    merge([
      part(new THREE.TorusGeometry(0.22, 0.018, 5, 20).rotateX(1.2), '#9fe8ff', { emis: 1.4 }),
      part(new THREE.TorusGeometry(0.27, 0.014, 5, 20).rotateX(-0.9).rotateZ(0.8), '#9fe8ff', { emis: 1.1 }),
    ]),
  ],
  seal: () => [new THREE.BufferGeometry(), new THREE.BufferGeometry()],
  rune: () => [
    merge([
      part(cyl(0.62, 0.74, 0.16, 8).translate(0, 0.06, 0), '#6a6874', ST),
      part(roughen(cyl(0.24, 0.42, 1.5, 6), 0.12, 3, 6).translate(0, 0.86, 0), '#7c7a88', { pat: PAT.STONE, flat: true }),
      part(roughen(new THREE.ConeGeometry(0.25, 0.3, 6), 0.06, 3, 2).translate(0, 1.74, 0), '#8a8896', { pat: PAT.STONE, flat: true }),
    ]),
    merge([
      part(new THREE.TorusGeometry(0.3, 0.035, 6, 20).rotateX(1.571).translate(0, 1.42, 0), '#c8d0e0', { emis: 0.25 }),
      part(new THREE.TorusGeometry(0.4, 0.03, 6, 20).rotateX(1.571).translate(0, 0.62, 0), '#c8d0e0', { emis: 0.25 }),
      part(new THREE.OctahedronGeometry(0.16).scale(0.8, 1.4, 0.8).translate(0, 2.14, 0), '#e0e6f4', { emis: 0.3, flat: true }),
    ]),
  ],
  shrine: () => [
    merge([
      part(cyl(0.8, 0.95, 0.18, 8).translate(0, 0.08, 0), '#7c7682', ST),
      part(cyl(0.6, 0.72, 0.16, 8).translate(0, 0.24, 0), '#8c8692', ST),
      part(roughen(cyl(0.2, 0.34, 0.8, 8), 0.08, 3, 3).translate(0, 0.7, 0), '#74707c', ST),
      part(new THREE.SphereGeometry(0.44, 18, 7, 0, 6.2832, 1.571, 1.2).translate(0, 1.5, 0), '#c79a4a', { pat: PAT.GILD, metal: 0.9 }),
      part(new THREE.TorusGeometry(0.44, 0.04, 6, 22).rotateX(1.571).translate(0, 1.5, 0), '#e0b45a', { pat: PAT.GILD, metal: 0.9 }),
    ]),
    merge([
      part(new THREE.OctahedronGeometry(0.2).scale(0.8, 1.5, 0.8), '#fff4d8', { emis: 1, flat: true }),
      part(new THREE.TorusGeometry(0.33, 0.02, 5, 22).rotateX(1.3), '#fff4d8', { emis: 1 }),
    ]),
  ],
  soul: () => [
    merge([part(cyl(0.7, 0.8, 0.05, 18).translate(0, 0.02, 0), '#3a2438', { emis: 0.1 })]),
    merge([
      part(new THREE.OctahedronGeometry(0.2).scale(0.8, 1.6, 0.8), '#ff9ae0', { emis: 1.3, flat: true }),
      part(new THREE.TorusGeometry(0.4, 0.02, 5, 22).rotateX(1.571), '#ff9ae0', { emis: 1 }),
    ]),
  ],
  // ---- riddles of the bosses on maps 6 to 10
  fyrfat: () => [
    merge([
      part(cyl(0.62, 0.8, 0.16, 8).translate(0, 0.08, 0), '#6a7488', ST),
      ...[0, 1, 2].map((i) =>
        part(
          cyl(0.05, 0.085, 1.25, 6)
            .rotateZ(0.3)
            .translate(0.44, 0.7, 0)
            .rotateY(i * 2.094),
          '#4a4c5a',
          { pat: PAT.IRON, metal: 0.75 },
        ),
      ),
      part(new THREE.TorusGeometry(0.42, 0.04, 6, 20).rotateX(Math.PI / 2).translate(0, 0.72, 0), '#c79a4a', { pat: PAT.GILD, metal: 0.9 }),
      part(new THREE.SphereGeometry(0.66, 22, 8, 0, 6.2832, 1.571, 1.2).translate(0, 1.5, 0), '#565a6c', { pat: PAT.IRON, metal: 0.75 }),
      part(new THREE.TorusGeometry(0.66, 0.06, 7, 26).rotateX(Math.PI / 2).translate(0, 1.5, 0), '#c79a4a', { pat: PAT.GILD, metal: 0.9 }),
      ...[0, 1, 2, 3, 4, 5].map((i) =>
        part(new THREE.ConeGeometry(0.05, 0.24, 5).translate(Math.cos(i * 1.047) * 0.66, 1.64, Math.sin(i * 1.047) * 0.66), '#c79a4a', IR),
      ),
    ]),
    merge(
      [0, 1, 2, 3, 4, 5, 6].map((i) =>
        part(
          new THREE.IcosahedronGeometry(i ? 0.18 : 0.26, 1).translate(
            i ? Math.cos(i * 1.047) * 0.34 : 0,
            1.44 + (i % 2) * 0.05,
            i ? Math.sin(i * 1.047) * 0.34 : 0,
          ),
          '#5a4a48',
          { emis: 0.05, flat: true },
        ),
      ),
    ),
  ],
  krutt: () => [
    merge([
      part(
        new THREE.LatheGeometry(
          [
            [0, 0],
            [0.4, 0],
            [0.47, 0.2],
            [0.52, 0.55],
            [0.47, 0.9],
            [0.4, 1.1],
            [0, 1.1],
          ].map(([x, y]) => new THREE.Vector2(x, y)),
          18,
        ),
        '#8a5430',
        BR,
      ),
      ...[0.12, 0.36, 0.74, 0.98].map((y) =>
        part(new THREE.TorusGeometry(0.515 - Math.abs(y - 0.55) * 0.17, 0.035, 6, 22).rotateX(Math.PI / 2).translate(0, y, 0), '#5a5c68', {
          pat: PAT.IRON,
          metal: 0.8,
        }),
      ),
      part(new THREE.SphereGeometry(0.2, 12, 8).scale(1, 1, 0.3).translate(0, 0.56, 0.5), '#e8c03a', { emis: 0.25 }),
    ]),
    merge([
      part(new THREE.TorusGeometry(0.2, 0.03, 6, 12, 3.6).translate(0.16, 1.16, 0), '#d8c8a0', { emis: 0.1 }),
      part(new THREE.OctahedronGeometry(0.075).translate(0.34, 1.05, 0), '#ffb03a', { emis: 1.6 }),
      part(cyl(0.36, 0.36, 0.04, 16).translate(0, 1.11, 0), '#c83a22', {
        emis: 0.12,
      }),
    ]),
  ],
  lynstang: () => [
    merge([
      part(cyl(0.7, 0.86, 0.2, 8).translate(0, 0.1, 0), '#8088a0', ST),
      part(cyl(0.46, 0.6, 0.26, 8).translate(0, 0.32, 0), '#98a0b8', ST),
      part(cyl(0.05, 0.11, 2.8, 8).translate(0, 1.75, 0), '#c8843a', {
        metal: 0.9,
        pat: PAT.IRON,
      }),
      ...[0.75, 1.15, 1.55].map((y, i) =>
        part(new THREE.TorusGeometry(0.26 - i * 0.05, 0.045, 7, 18).rotateX(Math.PI / 2).translate(0, y, 0), '#e0a050', IR),
      ),
      ...[0, 1, 2].map((i) =>
        part(
          cyl(0.015, 0.03, 0.7, 5)
            .rotateZ(-0.7)
            .translate(0.24, 3.15, 0)
            .rotateY(i * 2.094),
          '#d0d4e0',
          IR,
        ),
      ),
    ]),
    merge([
      part(new THREE.IcosahedronGeometry(0.24, 2).translate(0, 3.15, 0), '#b0a8ff', { emis: 0.3 }),
      ...[0.95, 1.35, 1.75].map((y) =>
        part(new THREE.TorusGeometry(0.17, 0.02, 5, 16).rotateX(Math.PI / 2).translate(0, y, 0), '#b0a8ff', { emis: 0.3 }),
      ),
    ]),
  ],
};
/** The seal is an old chest in chains. */
const chained = MAKE.chest;
MAKE.seal = () => {
  const [a, b] = chained(),
    link = (x: number, y: number, z: number, i: number) =>
      part(
        new THREE.TorusGeometry(0.075, 0.024, 5, 10)
          .scale(1, 1.4, 1)
          .rotateZ(1.571)
          .rotateX(i % 2 ? 1.571 : 0)
          .translate(x, y, z),
        '#8a86a8',
        IR,
      ),
    chain: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8 - 0.5;
    chain.push(link(t * 1.1, 0.42 + t * 0.55, 0.38, i), link(t * 1.1, 0.42 - t * 0.55, 0.4, i + 1));
  }
  return [
    // lid and all, since it cannot be opened yet
    merge([a, b.translate(0, 0.5, -0.31), ...chain, part(cyl(1.0, 1.15, 0.14, 8).translate(0, 0, 0), '#4a4456', ST)]),
    merge([
      part(cyl(0.17, 0.17, 0.08, 14).rotateX(1.571).translate(0, 0.42, 0.45), '#c8a8ff', { emis: 1.2 }),
      part(new THREE.TorusGeometry(0.24, 0.03, 6, 18).translate(0, 0.42, 0.44), '#c8a8ff', { emis: 0.9 }),
    ]),
  ];
};
const INFO: Record<PropKind, { r: number; hit: boolean; solid: boolean }> = {
  /** Something under the leaves. s is 1 once it is dug up. */
  cache: { r: 0.5, hit: true, solid: false },
  wisp: { r: 0.3, hit: false, solid: false },
  seal: { r: 0.75, hit: false, solid: true },
  /** s is ten times the stone's number, plus 1 while it sings and 2 when it has been answered. */
  rune: { r: 0.5, hit: false, solid: true },
  /** s is the number of the blessing. */
  shrine: { r: 0.6, hit: false, solid: true },
  /** Where a twin fell. s runs from 0 to 1, and then it stands up again. */
  soul: { r: 0.4, hit: false, solid: false },
  lantern: { r: 0.6, hit: true, solid: false },
  grave: { r: 0.85, hit: false, solid: true },
  basin: { r: 1.05, hit: false, solid: true },
  crystal: { r: 0.6, hit: false, solid: true },
  chest: { r: 0.6, hit: true, solid: true },
  altar: { r: 0.8, hit: false, solid: true },
  /** The lantern of a place. s runs from 0, dark, to 1, burning. */
  beacon: { r: 0.95, hit: false, solid: true },
  /** Struck alight, s is 0 or 1. */
  fyrfat: { r: 0.8, hit: true, solid: true },
  krutt: { r: 0.6, hit: false, solid: false },
  /** s runs from 0 to 1 as it is charged. */
  lynstang: { r: 0.7, hit: false, solid: true },
};

export class Prop {
  pos: THREE.Vector3;
  r: number;
  hit: boolean;
  solid: boolean;
  hits = 0;
  group = new THREE.Group();
  private a: THREE.Mesh;
  private b: THREE.Mesh;
  private ub = solidUniforms();
  private t = 0;
  private grow = 0;
  private at = 0;
  private kick = 0;
  gone = false;
  private out = 0;
  private last: number;
  private glow = new THREE.Vector3();
  constructor(
    public id: number,
    public kind: PropKind,
    x: number,
    z: number,
    public s = 0,
  ) {
    const [g, h] = MAKE[kind](),
      i = INFO[kind];
    this.r = i.r;
    this.hit = i.hit;
    this.solid = i.solid;
    this.pos = new THREE.Vector3(x, heightAt(x, z), z);
    this.a = castAndReflect(new THREE.Mesh(g, solidMat()));
    this.b = castAndReflect(new THREE.Mesh(h, solidMat(this.ub)));
    this.group.add(this.a, this.b);
    this.group.position.copy(this.pos);
    this.last = s;
    if (kind === 'chest') {
      this.b.position.set(0, 0.5, -0.31);
      this.group.rotation.y = 0.785;
    }
    if (kind === 'grave' || kind === 'seal') this.group.rotation.y = 0.785;
  }
  set(s: number) {
    if (s !== this.s) {
      this.s = s;
      this.at = 0;
    }
  }
  bump() {
    this.kick = 1;
  }
  remove() {
    this.gone = true;
  }
  /** Returns true when it has fully left the scene. */
  update(dt: number, fx: Fx) {
    this.t += dt;
    this.at += dt;
    this.kick *= Math.exp(-7 * dt);
    if (this.gone) this.out += dt * 2.2;
    this.grow = Math.min(1, this.grow + dt * 2.6);
    const e = 1 - (1 - this.grow) ** 3,
      k = Math.max(0.001, e * (1 - this.out));
    this.group.scale.setScalar(k);
    this.group.position.y = this.pos.y - (1 - e) * 0.8;
    // Far away nobody sees the sparks, and the lights would take a slot from something that matters.
    if (Math.hypot(this.pos.x - G.uHero.value.x, this.pos.z - G.uHero.value.z) > 24) {
      if (this.kind === 'beacon') this.ub.uFlash.value = Math.min(1, this.s) * 0.9;
      return this.out >= 1;
    }
    const F = this.ub.uFlash,
      C = this.ub.uFlashCol.value,
      p = this.pos,
      near = damp(12, dt);
    let want = 0,
      col: [number, number, number] = [1, 1, 1],
      light = 0;
    if (this.grow < 0.9 && Math.random() < dt * 40)
      fx.parts.add({
        x: p.x + rnd(-this.r, this.r),
        y: p.y + 0.1,
        z: p.z + rnd(-this.r, this.r),
        vy: rnd(0.5, 1.5),
        life: 0.6,
        s0: 0.3,
        s1: 0.8,
        shape: SHAPE.PUFF,
        add: 0,
        r: 0.2,
        g: 0.18,
        b: 0.17,
        a: 0.5,
      });
    if (this.kind === 'lantern') {
      const m = [
        [0.35, 1.0, 1.2],
        [0.6, 3.0, 0.8],
        [2.8, 2.6, 1.2],
        [3.0, 0.4, 0.4],
      ][this.s] as [number, number, number];
      col = m;
      want = [0.12, 0.62, 0.85, 0.6][this.s];
      light = [0.35, 1.0, 1.7, 1.0][this.s];
      this.b.scale.setScalar(1 + (this.s === 2 ? 0.14 * Math.exp(-this.at * 5) + 0.06 : 0) + this.kick * 0.15);
      this.group.rotation.z = Math.sin(this.t * 40) * this.kick * 0.12;
      if (this.s === 2 && Math.random() < dt * 50)
        fx.parts.add({
          x: p.x + rnd(-0.5, 0.5),
          y: p.y + 1.3,
          z: p.z + rnd(-0.5, 0.5),
          vy: rnd(1, 3),
          life: 0.7,
          s0: 0.12,
          s1: 0.03,
          r: 2.8,
          g: 2.6,
          b: 1.2,
        });
    }
    if (this.kind === 'crystal') {
      col = [2.8, 0.7, 2.6];
      want = this.s >= 1 ? 0.75 : this.s * 0.55;
      light = 0.3 + this.s * 1.5;
      this.b.position.y = Math.sin(this.t * 2) * 0.05 + this.s * 0.12;
      this.b.rotation.y += dt * (0.4 + this.s * 4);
      if (this.s > 0 && this.s < 1 && Math.random() < dt * 40) {
        const a = rnd(6.28);
        fx.parts.add({
          x: p.x + Math.cos(a),
          y: p.y + rnd(0.6, 2),
          z: p.z + Math.sin(a),
          vx: -Math.cos(a) * 2.4,
          vz: -Math.sin(a) * 2.4,
          life: 0.4,
          s0: 0.1,
          s1: 0.04,
          r: 2.7,
          g: 0.6,
          b: 2.3,
        });
      }
    }
    if (this.kind === 'basin') {
      this.b.position.y += ((this.s ? -0.42 : 0) - this.b.position.y) * damp(5, dt);
      col = [0.3, 0.8, 1.4];
      want = this.s ? 0 : 0.12 + 0.06 * Math.sin(this.t * 3);
      light = this.s ? 0 : 0.5;
      this.b.visible = !this.s || this.at < 0.7;
      if (this.s && this.at < 1.6 && Math.random() < dt * 60)
        fx.parts.add({
          x: p.x + rnd(-0.9, 0.9),
          y: p.y + 0.5,
          z: p.z + rnd(-0.9, 0.9),
          vy: rnd(1.5, 4),
          life: 1.2,
          drag: 1,
          s0: 0.5,
          s1: 1.7,
          shape: SHAPE.PUFF,
          add: 0.2,
          r: 0.5,
          g: 0.55,
          b: 0.6,
          a: 0.4,
        });
    }
    if (this.kind === 'grave') {
      col = [0.5, 1.2, 2.6];
      want = 0.2 + 0.1 * Math.sin(this.t * 4);
      light = 0.5;
      if (this.s) {
        this.group.rotation.x += (-1.35 - this.group.rotation.x) * damp(4, dt);
        this.solid = false;
        if (this.at > 1.2) this.gone = true;
      }
    }
    if (this.kind === 'chest') {
      this.b.rotation.x += ((this.s ? -1.9 : 0) - this.b.rotation.x) * damp(9, dt);
      col = [2.6, 1.9, 0.6];
      light = this.s ? 2.2 * Math.exp(-this.at * 0.5) : 0.6;
      if (!this.s) {
        this.group.position.y += Math.abs(Math.sin(this.t * 3)) * 0.05;
        this.group.rotation.z = Math.sin(this.t * 30) * (this.kick + (this.t % 2 < 0.25 ? 0.25 : 0)) * 0.08;
        if (Math.random() < dt * 8)
          fx.parts.add({
            x: p.x + rnd(-0.6, 0.6),
            y: p.y + rnd(0.2, 0.9),
            z: p.z + rnd(-0.6, 0.6),
            life: 0.4,
            s0: 0.3,
            s1: 0.05,
            shape: SHAPE.SPARK,
            rot: rnd(3),
            r: 2.6,
            g: 2,
            b: 0.8,
          });
      }
    }
    if (this.kind === 'altar') {
      this.b.position.y = 1.55 + Math.sin(this.t * 2.2) * 0.1 - (this.s ? 0.3 : 0);
      this.b.rotation.y += dt * 1.6;
      this.b.visible = !this.s;
      col = [3, 0.5, 0.6];
      light = this.s ? 0 : 1;
      want = 0.15;
      if (!this.s && Math.random() < dt * 14)
        fx.parts.add({
          x: p.x + rnd(-0.4, 0.4),
          y: p.y + 1.1,
          z: p.z + rnd(-0.4, 0.4),
          vy: rnd(0.6, 1.6),
          life: 0.8,
          s0: 0.1,
          s1: 0.03,
          r: 3,
          g: 0.5,
          b: 0.6,
        });
    }
    if (this.kind === 'cache') {
      col = [3, 2.2, 0.7];
      want = 0.3 + 0.3 * Math.max(0, Math.sin(this.t * 2.4));
      light = 0.55;
      if (this.s) this.gone = true;
      // One clear glint at a time, enough to make somebody look twice
      if (this.t % 1.5 < dt)
        fx.parts.add({
          x: p.x + rnd(-0.3, 0.3),
          y: p.y + rnd(0.3, 0.7),
          z: p.z + rnd(-0.3, 0.3),
          life: 0.7,
          s0: 0.75,
          s1: 0.05,
          shape: SHAPE.SPARK,
          rot: rnd(3),
          r: 3,
          g: 2.4,
          b: 1.2,
        });
    }
    if (this.kind === 'wisp') {
      col = [1.4, 2.8, 3.6];
      want = 0.6;
      light = 1.5;
      const y = 0.95 + Math.sin(this.t * 2.6 + this.id) * 0.16;
      this.a.position.y = this.b.position.y = y;
      this.b.rotation.y += dt * 3;
      this.b.rotation.x = Math.sin(this.t * 1.7) * 0.5;
      if (this.s) {
        this.gone = true;
        this.out = 1;
      }
      if (Math.random() < dt * 22)
        fx.parts.add({
          x: p.x + rnd(-0.2, 0.2),
          y: p.y + y + rnd(-0.2, 0.2),
          z: p.z + rnd(-0.2, 0.2),
          vy: rnd(0.2, 0.9),
          life: 0.8,
          s0: 0.1,
          s1: 0.03,
          r: 1.4,
          g: 2.6,
          b: 3.4,
        });
    }
    if (this.kind === 'seal') {
      col = [2, 1.4, 3.2];
      want = 0.35 + 0.25 * Math.sin(this.t * 3);
      light = this.s ? 1.6 : 0.9;
      this.b.visible = !this.s || this.at % 0.4 < 0.24;
      this.group.rotation.z = Math.sin(this.t * 32) * (this.s ? 0.35 : this.t % 3 < 0.3 ? 0.2 : 0) * 0.07;
    }
    if (this.kind === 'rune') {
      const st = this.s % 10;
      col = STONES[Math.floor(this.s / 10)] ?? STONES[0];
      want = st === 1 ? 0.95 : st ? 0.6 : 0.1;
      light = st === 1 ? 2.4 : st ? 1 : 0.18;
      this.b.position.y = st ? 0.06 * Math.sin(this.t * 6) : 0;
      if (st === 1 && Math.random() < dt * 60)
        fx.parts.add({
          x: p.x + rnd(-0.4, 0.4),
          y: p.y + rnd(0.4, 1.6),
          z: p.z + rnd(-0.4, 0.4),
          vy: rnd(1.5, 3.5),
          life: 0.6,
          s0: 0.12,
          s1: 0.03,
          r: col[0],
          g: col[1],
          b: col[2],
        });
    }
    if (this.kind === 'shrine') {
      col = BLESSINGS[this.s]?.col ?? [3, 2.4, 1];
      want = 0.45;
      light = 1.3;
      this.b.position.y = 1.95 + Math.sin(this.t * 2) * 0.08;
      this.b.rotation.y += dt * 1.4;
      if (Math.random() < dt * 14)
        fx.parts.add({
          x: p.x + rnd(-0.4, 0.4),
          y: p.y + 1.6,
          z: p.z + rnd(-0.4, 0.4),
          vy: rnd(0.6, 1.6),
          life: 1,
          s0: 0.1,
          s1: 0.03,
          r: col[0],
          g: col[1],
          b: col[2],
        });
    }
    if (this.kind === 'soul') {
      col = [3.2, 1.3, 2.6];
      want = 0.4 + this.s * 0.5;
      light = 0.8 + this.s * 1.4;
      this.b.position.y = 0.5 + this.s * 0.7 + Math.sin(this.t * 5) * 0.05;
      this.b.rotation.y += dt * (2 + this.s * 9);
    }
    if (this.kind === 'fyrfat') {
      col = [3.4, 1.3, 0.25];
      want = this.s ? 0.95 : 0.04;
      light = this.s ? 2 + 0.25 * Math.sin(this.t * 13) + 1.6 * Math.exp(-this.at * 3) : 0;
      if (this.s && Math.random() < dt * 80) {
        const a = rnd(6.28),
          d = rnd(0.42);
        fx.parts.add({
          x: p.x + Math.cos(a) * d,
          y: p.y + 1.5,
          z: p.z + Math.sin(a) * d,
          vy: rnd(1.4, 3.4),
          life: rnd(0.35, 0.8),
          s0: 0.42 - d * 0.5,
          s1: 0.05,
          shape: SHAPE.GLOW,
          r: 3.2,
          g: rnd(0.8, 1.6),
          b: 0.2,
        });
      } else if (!this.s && this.at < 1.2 && this.t > 1.5 && Math.random() < dt * 40)
        fx.parts.add({
          x: p.x + rnd(-0.4, 0.4),
          y: p.y + 1.5,
          z: p.z + rnd(-0.4, 0.4),
          vy: rnd(0.8, 2),
          life: 1,
          s0: 0.3,
          s1: 1,
          shape: SHAPE.PUFF,
          add: 0,
          r: 0.5,
          g: 0.55,
          b: 0.6,
          a: 0.45,
        });
    }
    if (this.kind === 'krutt') {
      col = [3.2, 0.9, 0.2];
      want = 0.12 + 0.12 * Math.sin(this.t * 6);
      light = 0.45;
      if (this.s) {
        if (!this.gone)
          fx.parts.burst(40, p.clone().setY(p.y + 0.8), 8, 7, {
            life: 0.8,
            grav: 12,
            s0: 0.16,
            s1: 0.03,
            r: 3.2,
            g: 1.4,
            b: 0.3,
          });
        this.gone = true;
        this.out = 1;
      } else if (Math.random() < dt * 20)
        fx.parts.add({
          x: p.x + 0.34,
          y: p.y + 1.06,
          z: p.z,
          vx: rnd(-0.8, 0.8),
          vz: rnd(-0.8, 0.8),
          vy: rnd(0.5, 1.8),
          grav: 4,
          life: 0.4,
          s0: 0.06,
          s1: 0.02,
          r: 3,
          g: 2,
          b: 0.6,
        });
    }
    if (this.kind === 'lynstang') {
      const full = this.s >= 1;
      col = [1.7, 1.6, 3.6];
      want = full ? 0.9 : this.s * 0.7 + 0.05;
      light = full ? 1.9 : 0.25 + this.s;
      if (Math.random() < dt * (6 + 60 * this.s)) {
        const a = rnd(6.28),
          y = rnd(0.7, 3.1);
        fx.parts.add({
          x: p.x + Math.cos(a) * 0.3,
          y: p.y + y,
          z: p.z + Math.sin(a) * 0.3,
          vx: rnd(-1.5, 1.5),
          vy: rnd(-1, 2),
          vz: rnd(-1.5, 1.5),
          life: 0.25,
          s0: 0.09,
          s1: 0.03,
          stretch: 0.2,
          r: 1.7,
          g: 1.6,
          b: 3.6,
        });
      }
    }
    if (this.kind === 'beacon') {
      const lit = this.s >= 1,
        q = lit ? 1 : this.s;
      col = [3, 2.05, 0.85];
      want = q * 0.9;
      light = lit ? 1.5 + 0.12 * Math.sin(this.t * 7) + 2.4 * Math.exp(-this.at * 1.6) : q * 0.8;
      this.b.position.y = lit ? Math.sin(this.t * 1.8) * 0.04 : 0;
      if (q > 0 && Math.random() < dt * (lit ? 7 : 26 * q + 4)) {
        const a = rnd(6.28),
          d = lit ? rnd(0.2, 2.6) : rnd(1.6, 3.4);
        fx.parts.add({
          x: p.x + Math.cos(a) * d,
          y: p.y + (lit ? rnd(0.2, 2.6) : 0.3),
          z: p.z + Math.sin(a) * d,
          vx: lit ? 0 : -Math.cos(a) * d * 1.1,
          vz: lit ? 0 : -Math.sin(a) * d * 1.1,
          vy: lit ? rnd(0.1, 0.5) : 2,
          sway: lit ? 0.6 : 0,
          life: lit ? rnd(1.5, 3) : 0.95,
          s0: 0.08,
          s1: 0.03,
          r: 3,
          g: 1.9,
          b: 0.7,
        });
      }
    }
    F.value += (Math.min(0.95, want + this.kick * 0.4) - F.value) * near;
    C.setRGB(...col);
    if (light > 0) {
      this.glow.set(...col).multiplyScalar(light * 0.55 * k);
      fx.light(
        new THREE.Vector3(p.x, p.y + (this.kind === 'beacon' ? 2.3 : 1.2), p.z),
        this.kind === 'beacon' ? 6.5 + Math.min(3.5, light * 1.6) : 4.4,
        this.glow,
        14,
      );
    }
    if (this.s !== this.last) this.last = this.s;
    return this.out >= 1;
  }
  dispose() {
    for (const m of [this.a, this.b]) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    this.group.removeFromParent();
  }
}
