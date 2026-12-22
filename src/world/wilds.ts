import * as THREE from 'three';
import { merge, part, PAT, roughen } from '../engine/util';
import type { Kit } from './kit';
import * as S from './sites';
import { edgeAt, paveAt, trailAt } from './terrain';
import { journey, type Journey, type Side, type Zone } from './zones';

type C3 = [number, number, number];
/** Places as [name, degrees around the boss, metres from it, radius, goal, amount, paving]. Then the detours. */
export const ROAD = {
  sol: journey(
    [
      ['The Crossroads', 52, 43, 15, 'waves', 3, 0.15],
      ['Stream Bed', 128, 42, 16, 'nests', 4, 0],
      ['The Old Oak', 196, 43, 16, 'hold', 56, 0.1],
      ['The Sun Temple', 262, 41, 16, 'hunt', 2, 1],
    ],
    [['The Forgotten Glade', 330, 42, 9, 0]],
  ),
  sopp: journey(
    [
      ["Mire's Edge", 20, 43, 15, 'waves', 3, 0],
      ['Lantern Pond', 316, 42, 16, 'hold', 56, 0.2],
      ['Rot Hollow', 246, 43, 16, 'nests', 4, 0],
      ['The Giant Cap', 178, 42, 17, 'waves', 4, 0.3],
    ],
    [["The Witch's Pocket", 104, 42, 9, 3]],
    -6,
  ),
  grav: journey(
    [
      ['The Church Gate', 74, 43, 15, 'waves', 3, 1],
      ['The Nameless', 146, 43, 17, 'nests', 4, 0.3],
      ['Chapel Ruins', 216, 42, 16, 'hold', 59, 1],
      ['The Bone Heap', 284, 43, 16, 'hunt', 2, 0.2],
    ],
    [["Plunderer's Grave", 6, 42, 9, 0]],
  ),
  gloed: journey(
    [
      ['Mine Entrance', 30, 44, 15, 'waves', 3, 0.4],
      ['The Rails', 102, 43, 16, 'hunt', 2, 0.4],
      ['The Slag Furnaces', 172, 44, 17, 'nests', 5, 0.6],
      ['Hall of Chains', 242, 43, 17, 'hold', 62, 1],
    ],
    [['The Gold Vein', 306, 43, 9, 3]],
    6,
  ),
  avgrunn: journey(
    [
      ['The Last Step', 60, 44, 15, 'waves', 4, 1],
      ['Garden of Eyes', 350, 43, 17, 'nests', 5, 0.5],
      ['Bridge of Bones', 282, 44, 16, 'hunt', 2, 1],
      ['The Silence', 212, 43, 17, 'hold', 44, 1],
    ],
    [['What Was Left Behind', 136, 42, 9, 0]],
    -7,
  ),
  frost: journey(
    [
      ['The Snow Gate', 118, 44, 15, 'waves', 4, 0.2],
      ['The Longhouses', 48, 43, 17, 'hold', 60, 0.5],
      ['The Glacier', 338, 43, 16, 'nests', 5, 0],
      ['The Frozen Giant', 268, 43, 17, 'hunt', 2, 0.2],
    ],
    [["The Bear's Den", 192, 42, 9, 3]],
    6,
  ),
  hav: journey(
    [
      ['Wreck Beach', 210, 44, 16, 'nests', 5, 0],
      ['Coral Garden', 280, 43, 16, 'waves', 4, 0.3],
      ['Hall of the Sea King', 350, 43, 17, 'hunt', 2, 1],
      ['The Pearl Well', 62, 43, 16, 'hold', 62, 1],
    ],
    [["The Captain's Cabin", 136, 42, 9, 0]],
    -6,
  ),
  sand: journey(
    [
      ['Caravan Camp', 40, 44, 16, 'waves', 4, 0],
      ['The Oasis', 110, 43, 17, 'hold', 62, 0],
      ["The Sphinx's Gaze", 180, 43, 17, 'hunt', 2, 0.8],
      ['Hall of Coffins', 250, 43, 16, 'nests', 5, 1],
    ],
    [["The Grave Robbers' Hole", 324, 42, 9, 0]],
    7,
  ),
  storm: journey(
    [
      ['The Stairway Up', 160, 44, 15, 'waves', 4, 0.8],
      ['The Windmills', 88, 43, 17, 'hunt', 2, 0.4],
      ["The Dragon's Nest", 18, 43, 16, 'nests', 5, 0.1],
      ['The Sky Temple', 306, 43, 17, 'hold', 48, 1],
    ],
    [["The Bell Ringer's Ledge", 236, 42, 9, 0]],
    -7,
  ),
  krone: journey(
    [
      ['The Antechamber', 300, 44, 16, 'waves', 4, 1],
      ['The Feasting Tables', 228, 43, 17, 'nests', 5, 1],
      ['Hall of Mirrors', 156, 43, 16, 'hunt', 2, 1],
      ['The Throne Room', 86, 44, 18, 'hold', 54, 1],
    ],
    [['The Treasury', 14, 42, 9, 0]],
    5,
  ),
};

/** Run `fn` for a spot given as metres right and up on the screen from the middle of a place. */
export const from =
  (c: Zone | Side) =>
  (right: number, up: number): [number, number] => [c.x + (right - up) * 0.7071, c.z - (right + up) * 0.7071];
/** Clear of the path, the lantern and the middle of every place, so small things never block a fight. */
export const quiet = (J: Journey) => (x: number, z: number) =>
  trailAt(x, z) > 2.6 && [...J.zones, ...J.sides].every((c) => Math.hypot(x - c.x, z - c.z) > c.r * 0.55);
/** Lights along every road, so the way on can be seen from the place before. */
export const lanes = (J: Journey, fn: (x: number, z: number, i: number) => void, side = 3.2) => {
  let n = 0;
  for (const p of J.paths)
    for (const i of [2, 4, 6]) {
      const [ax, az] = p.pts[i - 1],
        [bx, bz] = p.pts[i + 1],
        L = Math.hypot(bx - ax, bz - az),
        s = n % 2 ? side : -side,
        x = p.pts[i][0] - ((bz - az) / L) * s,
        z = p.pts[i][1] + ((bx - ax) / L) * s;
      if ([...J.zones, ...J.sides].every((c) => Math.hypot(x - c.x, z - c.z) > c.r + 0.5) && Math.hypot(x, z) > 20) fn(x, z, n);
      n++;
    }
};

export function buildSol(k: Kit, R: number) {
  const J = ROAD.sol,
    [Z0, Z1, Z2, Z3] = J.zones,
    m = k.mobile,
    free = quiet(J);
  k.fill(1.2, 14, m ? 29 : 23, 2.3, (x, z) => k.tree(x, z, 0.9 + k.R() * 0.45), k.tall);
  k.fill(0.4, 8, 13, 0.9, (x, z) => k.bush(x, z, k.R() < 0.12 ? '#a8571d' : k.pick(['#3c7a2c', '#4a8a2e', '#5c9430', '#2c6440'])));
  k.fill(-1.8, 7, 7.5, 0.6, (x, z) => k.fern(x, z, k.pick(['#4f8f2f', '#3a7c3a', '#5a9a3a']), 0.8 + k.R() * 0.7));
  k.fill(-30, 0, 11, 0.8, (x, z) => k.rock(x, z, 0.05 + k.R() * 0.13, false));
  k.fill(-3.2, 1, 90, 5, (x, z) => k.rock(x, z, k.rnd(0.5, 1.15)), free);
  k.fill(
    -30,
    -1,
    60,
    3,
    (x, z) => k.bush(x, z, k.pick(['#4a8a2e', '#5c9430']), k.rnd(0.25, 0.42)),
    (x, z) => trailAt(x, z) > 2 && paveAt(x, z) < 0.3,
  );
  // --- the road
  lanes(J, (x, z, i) =>
    i % 3 ? k.shroom(x, z, i % 2 ? '#35e0c8' : '#b45cff', i % 2 ? [0.2, 1.5, 1.2] : [1.0, 0.35, 1.7]) : k.lanternPost(x, z),
  );
  // --- the crossroads: somebody camped here not long ago
  let q = from(Z0);
  S.camp(k, ...q(-5.5, 5.5));
  S.hollowLog(k, ...q(9.5, 2.5), 0.4, 4.6);
  S.banner(k, ...q(4.4, 8.8), '#3a6a8a');
  k.pillar(...q(-9.5, -4), 1.3, 0.08);
  k.pillar(...q(8, -6.5), 0.8, -0.06);
  // --- the brook
  q = from(Z1);
  S.lilies(k, ...q(-1, 7.5), 8, 60, '#ffd9f0');
  S.stones(k, ...q(5.8, -1), 4.2, 9, '#7dffb0', [0.4, 1.6, 0.8]);
  S.hollowLog(k, ...q(-8.6, -3.5), 1.5, 5, '#c98a3a');
  k.shroom(...q(-11, 3), '#35e0c8', [0.2, 1.5, 1.2]);
  // --- the old oak
  q = from(Z2);
  S.oldOak(k, ...q(0, 8.2));
  k.shroom(...q(-6, 7), '#b45cff', [1.0, 0.35, 1.7]);
  k.shroom(...q(6.5, 8), '#35e0c8', [0.2, 1.4, 1.2]);
  k.rock(...q(9.5, -3), 1.1);
  k.rock(...q(10.8, -2), 0.6);
  // --- the sun temple
  q = from(Z3);
  S.temple(k, ...q(0, 8.6), 0.785);
  k.pillar(...q(-9.6, -1), 1.2, 0.07);
  k.pillar(...q(9.8, 0.5), 2.4);
  k.pillar(...q(6.4, -8), 0.6, 0.05);
  drum(k, ...q(-6.8, -6.4), 0.3);
  // --- the forgotten glade
  q = from(J.sides[0]);
  S.hoard(k, ...q(0, 3.6));
  S.stones(k, ...q(0, 1.5), 6.6, 9, '#ffd36a', [2.0, 1.3, 0.4]);
  // --- where the king waits
  for (const [x, z, s] of [
    [-16.4, 1.8, 1.2],
    [-15.4, 3.4, 0.7],
    [3.4, -16.6, 1.1],
    [5.0, -16.0, 0.6],
    [16.4, -6.4, 1.0],
    [-6.2, 16.0, 0.95],
    [-3.4, -10.8, 0.7],
    [-5.0, -10.6, 0.45],
  ])
    k.rock(x, z, s);
  k.pillar(-10.6, 0.8, 2.9, 0.04);
  k.pillar(1.0, -11.8, 3.1);
  k.pillar(8.2, -8.6, 1.2, -0.09);
  k.pillar(11.8, -0.4, 0.7);
  k.pillar(-7.4, 9.6, 1.0, 0.1);
  drum(k, 6.6, -11.2, 0.5);
  k.arch(-11.2, -12.4, 0.75, '#46d8ff');
  k.block(-11.2, -12.4, 1.9);
  k.crystals(-11.2, -12.4, '#5fdcff', [0.35, 1.7, 2.4], 3, 0.5);
  S.lilies(k, -9.5, -8, 5, 34, '#ffd9f0');
  k.shroom(-16.0, -0.4, '#35e0c8', [0.2, 1.5, 1.2]);
  k.shroom(-3.4, -15.8, '#b45cff', [1.1, 0.35, 1.8]);
  k.shroom(14.8, -4.6, '#35e0c8', [0.2, 1.4, 1.2]);
  k.shroom(-9.8, 13.2, '#b45cff', [1.0, 0.35, 1.7]);
  void R;
}
/** A fallen column, still in one line. */
export function drum(k: Kit, x: number, z: number, ry: number, col = '#87908b') {
  k.add(
    merge(
      [0, 1, 2, 3].map((i) =>
        part(
          roughen(new THREE.CylinderGeometry(0.4, 0.41, 0.62, 12, 2), 0.16, 2, i * 9)
            .rotateZ(Math.PI / 2)
            .translate(i * 0.68 - 1, 0.34, (k.R() - 0.5) * 0.12),
          col,
          { pat: PAT.STONE, flat: true },
        ),
      ),
    ),
    x,
    z,
    { ry },
  );
  k.block(x, z, 1.1);
}
const reed = () =>
  merge([
    part(new THREE.CylinderGeometry(0.012, 0.02, 1.0, 4).translate(0, 0.5, 0), '#5a6a3a', { wind: 1 }),
    part(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 6).translate(0, 0.95, 0), '#5a3a22', { wind: 1 }),
  ]);
const reeds = (k: Kit, x: number, z: number) => {
  for (let j = 0; j < 6; j++)
    k.inst('reed', reed, x + k.rnd(-0.35, 0.35), z + k.rnd(-0.35, 0.35), { s: k.rnd(0.6, 1.15), rz: k.rnd(-0.15, 0.15), ry: k.R() * 6 });
};

export function buildSopp(k: Kit) {
  const J = ROAD.sopp,
    [Z0, Z1, Z2, Z3] = J.zones,
    m = k.mobile,
    free = quiet(J),
    caps: [string, string, C3][] = [
      ['#8a3a7a', '#e58bff', [1.3, 0.5, 1.9]],
      ['#2f6f86', '#6ff0ff', [0.3, 1.5, 1.9]],
      ['#a8503a', '#ffb27a', [1.7, 0.8, 0.4]],
    ];
  let n = 0;
  k.fill(
    1.2,
    12,
    m ? 44 : 36,
    3,
    (x, z) => {
      const [c, g, l] = k.pick(caps);
      k.toadstool(x, z, k.rnd(0.9, 1.7), c, g, n++ % 4 ? undefined : l);
    },
    k.tall,
  );
  k.fill(1.5, 12, 70, 3, (x, z) => k.deadTree(x, z, k.rnd(0.9, 1.35), k.pick(['#3a3a34', '#33393a'])), k.tall);
  k.fill(-1.8, 8, 9, 0.7, (x, z) => k.fern(x, z, k.pick(['#2f6a55', '#3c5f7a', '#5a4a7a']), k.rnd(0.8, 1.6)));
  k.fill(0.3, 7, 20, 1.1, (x, z) => k.bush(x, z, k.pick(['#2a5a50', '#35506a', '#4a3a68'])));
  k.fill(-30, 2, 46, 2.4, (x, z) => reeds(k, x, z), free, true);
  k.fill(-30, 0, 14, 0.9, (x, z) => k.rock(x, z, 0.05 + k.R() * 0.12, false, '#565f66'));
  k.fill(-3, 1, 110, 5, (x, z) => k.rock(x, z, k.rnd(0.5, 1.1), true, '#565f66'), free);
  k.fill(
    -30,
    -0.5,
    150,
    6,
    (x, z) =>
      k.shroom(
        x,
        z,
        k.pick(['#35e0c8', '#b45cff', '#ff8ad0']),
        k.pick<C3>([
          [0.2, 1.3, 1.1],
          [1, 0.4, 1.6],
        ]),
        4,
        0.35,
      ),
    (x, z) => trailAt(x, z) > 2.4,
  );
  lanes(J, (x, z, i) => k.toadstool(x, z, 0.5, ...caps[i % 3]));
  // --- the edge of the bog
  let q = from(Z0);
  S.camp(k, ...q(-5, 6), '#5a4a7a', [2.6, 1.5, 0.6]);
  S.hollowLog(k, ...q(8.5, 4), 0.9, 5, '#e58bff');
  S.banner(k, ...q(3.4, 9.6), '#7a3a8a');
  // --- the lantern pond
  q = from(Z1);
  S.lilies(k, ...q(0, 8), 7.5, 70, '#c8f4ff', 0.9);
  S.lilies(k, ...q(9, -4), 4.5, 30, '#c8f4ff', 0.9);
  k.toadstool(...q(-9.5, 5), 1.0, ...caps[1]);
  k.toadstool(...q(9.5, 5.4), 0.8, ...caps[0]);
  // --- the rotting slope
  q = from(Z2);
  S.hollowLog(k, ...q(-7, 6), 0.3, 6, '#ffb27a');
  S.hollowLog(k, ...q(8, 4.6), 1.9, 4.6, '#e58bff');
  S.giantBones(k, ...q(0, 9), 0.785, 0.62, '#b8b89a', '#c77bff', [1.1, 0.5, 1.8]);
  k.deadTree(...q(-10.5, -2), 1.3, '#4a4438');
  // --- the great cap
  q = from(Z3);
  k.toadstool(...q(0, 10.4), 3.1, '#8a2f5a', '#ff9ade', [2.0, 0.6, 1.7]);
  k.toadstool(...q(-6.6, 8.4), 1.4, ...caps[0]);
  k.toadstool(...q(7, 7.6), 1.1, ...caps[2]);
  S.stones(k, ...q(0, 1), 11.5, 11, '#c77bff', [1.1, 0.5, 1.8], '#5f6672');
  // --- the witch's pocket
  q = from(J.sides[0]);
  S.hoard(k, ...q(0, 3.6), [1.8, 1.5, 0.8]);
  k.toadstool(...q(-4.6, 4), 1.0, ...caps[1]);
  k.toadstool(...q(4.6, 4.4), 0.9, ...caps[0]);
  // --- the mother's bed
  k.toadstool(-5.6, 2.6, 0.62, ...caps[0]);
  k.toadstool(7.2, -1.2, 0.55, ...caps[1]);
  k.toadstool(-1.2, -12.6, 0.8, ...caps[1]);
  k.toadstool(3.2, 11.4, 0.5, ...caps[2]);
  k.rock(-15.6, 1.4, 1.1, true, '#565f66');
  k.rock(5.8, -15, 1.2, true, '#565f66');
  k.arch(-11.8, -12.2, 0.78, '#c77bff', '#5f6672');
  k.block(-11.8, -12.2, 1.9);
}

export function buildGrav(k: Kit, R: number) {
  const J = ROAD.grav,
    [Z0, Z1, Z2, Z3] = J.zones,
    m = k.mobile,
    free = quiet(J),
    rows = (cx: number, cz: number, r0: number, r1: number, gap: number, keep: number) => {
      for (let i = -5; i <= 5; i++)
        for (let j = -5; j <= 5; j++) {
          const x = cx + i * gap + (k.R() - 0.5) * 1.2,
            z = cz + j * gap + (k.R() - 0.5) * 1.2,
            d = Math.hypot(x - cx, z - cz);
          if (d < r0 || d > r1 || k.R() > keep || trailAt(x, z) < 2.6 || edgeAt(x, z) > -1.4) continue;
          k.tomb(x, z);
        }
    };
  k.fill(1.8, 13, m ? 48 : 38, 2.9, (x, z) => k.deadTree(x, z, k.rnd(0.95, 1.6), k.pick(['#33302f', '#3d3733', '#2b2a2e'])), k.tall);
  k.fill(1, 9, 42, 1.8, (x, z) => k.tomb(x, z));
  k.fill(-2, 8, 15, 0.9, (x, z) => k.fern(x, z, k.pick(['#2f4448', '#39424a', '#2a3a34']), k.rnd(0.7, 1.2)));
  k.fill(-30, 0, 13, 0.9, (x, z) => k.rock(x, z, 0.05 + k.R() * 0.11, false, '#59606c'));
  k.fill(-30, 1, 105, 4, (x, z) => k.inst('skull', skull, x, z, { ry: k.R() * 6 }));
  k.fill(
    -30,
    -1.5,
    150,
    6,
    (x, z) => k.candles(x, z, 5 + Math.floor(k.R() * 4)),
    (x, z) => trailAt(x, z) > 2.4,
  );
  // iron fence along the camera's far side of every place
  for (const c of [...J.zones, { x: 0, z: 0, r: R }]) {
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283,
        b = ((i + 0.86) / n) * 6.283,
        r = c.r + 0.9,
        p: [number, number, number, number] = [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, c.x + Math.cos(b) * r, c.z + Math.sin(b) * r],
        mx = (p[0] + p[2]) / 2,
        mz = (p[1] + p[3]) / 2;
      if (Math.cos(a) + Math.sin(a) > 1.1 || edgeAt(mx, mz) < -0.4 || trailAt(p[0], p[1]) < 5.4 || trailAt(p[2], p[3]) < 5.4) continue;
      k.fence(...p);
    }
  }
  lanes(J, (x, z) => k.lanternPost(x, z, [0.5, 1.2, 2.2], 2.6, '#8fd0ff'));
  // --- the church gate
  let q = from(Z0);
  k.arch(...q(0, 10.4), 0.785, '#8fc8ff', '#626a78', 1.2);
  k.block(...q(0, 10.4), 2.1);
  k.lanternPost(...q(-4, 9), [0.5, 1.2, 2.2], 2.6, '#8fd0ff');
  k.lanternPost(...q(4, 9), [0.5, 1.2, 2.2], 2.6, '#8fd0ff');
  rows(Z0.x, Z0.z, 8.5, 13.5, 3.6, 0.5);
  S.cart(k, ...q(8.4, -4.6), 0.9, '#4a4238');
  // --- the nameless
  rows(Z1.x, Z1.z, 5.5, 15.5, 3.3, 0.72);
  // --- the chapel
  q = from(Z2);
  S.chapel(k, ...q(0, 9.6), 0.785);
  rows(Z2.x, Z2.z, 10, 14.6, 3.4, 0.45);
  // --- the hill of bones
  q = from(Z3);
  S.giantBones(k, ...q(-1, 7), 0.785, 1.05);
  k.fill(
    -30,
    -1,
    9,
    1.1,
    (x, z) => k.inst('skull', skull, x, z, { ry: k.R() * 6, s: k.rnd(0.8, 1.5) }),
    (x, z) => Math.hypot(x - Z3.x, z - Z3.z) < 14 && free(x, z),
  );
  k.deadTree(...q(10, 5), 1.3, '#4a4548');
  // --- the robber's grave
  q = from(J.sides[0]);
  S.hoard(k, ...q(0, 3.4));
  rows(J.sides[0].x, J.sides[0].z, 4.4, 8.6, 2.8, 0.7);
  // --- the bell yard
  rows(0, 0, 7.6, R - 1.8, 4, 0.55);
  crypt(k, -13.4, -14.0);
}
const skull = () =>
  merge([
    part(new THREE.SphereGeometry(0.15, 10, 7).scale(1, 0.95, 1.1).translate(0, 0.12, 0), '#cfc6ae', { pat: PAT.BONE }),
    part(new THREE.SphereGeometry(0.045, 6, 4).translate(-0.06, 0.14, 0.13), '#0a0a0c'),
    part(new THREE.SphereGeometry(0.045, 6, 4).translate(0.06, 0.14, 0.13), '#0a0a0c'),
    part(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5).rotateZ(1.5).translate(0.3, 0.03, 0), '#cfc6ae', { pat: PAT.BONE }),
  ]);
function crypt(k: Kit, x: number, z: number) {
  const B = { pat: PAT.BRICK },
    g = [
      part(new THREE.BoxGeometry(5.2, 3.2, 4), '#5d6474', B).translate(0, 1.6, 0),
      part(new THREE.BoxGeometry(5.8, 0.35, 4.6), '#6a7180', { pat: PAT.STONE }).translate(0, 3.3, 0),
      part(new THREE.BoxGeometry(1.5, 2.2, 0.3), '#0a0c14').translate(0, 1.1, 2.0),
      part(new THREE.CylinderGeometry(0.01, 3.4, 1.5, 4, 1).rotateY(0.785).scale(1, 1, 0.8), '#4a5162', { pat: PAT.ROOF }).translate(
        0,
        4.2,
        0,
      ),
      part(new THREE.BoxGeometry(0.1, 0.5, 0.06), '#7fb2ff', { pat: PAT.RUNE, emis: 1.6 }).translate(0, 2.75, 2.2),
      part(new THREE.BoxGeometry(0.36, 0.1, 0.06), '#7fb2ff', { pat: PAT.RUNE, emis: 1.6 }).translate(0, 2.85, 2.2),
    ];
  for (const s of [-1, 1])
    for (const q of [1.05, 2.3])
      g.push(part(new THREE.CylinderGeometry(0.2, 0.24, 2.9, 10), '#7a818f', { pat: PAT.STONE }).translate(s * q, 1.5, 2.35));
  k.add(merge(g), x, z, { ry: 0.76, y: 0.1 });
  k.block(x, z, 3.0);
  k.lamp(x + 1.8, 1.4, z + 1.8, 5, [0.4, 0.8, 2.0]);
}
export function buildGloed(k: Kit, R: number) {
  const J = ROAD.gloed,
    [Z0, Z1, Z2, Z3] = J.zones,
    m = k.mobile,
    free = quiet(J),
    I = { metal: 0.8 };
  k.fill(1.0, 13, m ? 17 : 13, 1.9, (x, z, d) => k.basalt(x, z, 3 + Math.floor(k.R() * 4), k.rnd(1.6, 3.4) + Math.min(3, d * 0.3)), k.tall);
  k.fill(0.4, 4, 26, 1.6, (x, z) => k.basalt(x, z, 3, k.rnd(0.4, 1.0)));
  k.fill(-3, 0.5, 80, 5, (x, z) => k.basalt(x, z, 3 + Math.floor(k.R() * 3), k.rnd(0.9, 1.9)), free);
  k.fill(-30, 1.5, 9, 0.8, (x, z) => k.rock(x, z, 0.06 + k.R() * 0.16, false, '#3d3331', PAT.HIDE));
  k.fill(-4, 1, 120, 6, (x, z) => k.crystals(x, z, '#ff6a2a', [2.2, 0.75, 0.2], 6, k.rnd(0.8, 1.3)), free);
  lanes(J, (x, z) => k.lanternPost(x, z, [2.7, 1.3, 0.4], 2.4, '#ffb45a'));
  for (const p of J.paths.slice(0, 3)) S.rails(k, p.pts.slice(1, -1), [3]);
  J.paths.slice(0, 3).forEach((p) => {
    const [ax, az] = p.pts[4],
      [bx, bz] = p.pts[5];
    S.propping(k, ax, az, Math.atan2(bx - ax, bz - az), 6.4);
  });
  // --- the way in
  let q = from(Z0);
  S.propping(k, ...q(0, 9.6), 0.785, 5.4);
  S.propping(k, ...q(0, 12.4), 0.785, 5.4, false);
  S.cart(k, ...q(-6.5, 6), 1.8, '#3a2c28');
  S.camp(k, ...q(7, 4.6), '#6a4030');
  // --- the junction
  q = from(Z1);
  S.rails(k, [q(-13, 5), q(-5, 6.4), q(4, 5.4), q(13, 7)], [1]);
  S.propping(k, ...q(-9, 5.6), 2.2, 4.4);
  S.propping(k, ...q(9, 6.2), 2.4, 4.4);
  S.furnace(k, ...q(0, 11), 0.785, 0.85);
  // --- the smelters
  q = from(Z2);
  S.furnace(k, ...q(-7.6, 9), 0.6, 0.95);
  S.furnace(k, ...q(0, 11.6), 0.785, 1.15);
  S.furnace(k, ...q(7.6, 9), 0.95, 0.95);
  for (const [r, u] of [
    [-10.5, -3],
    [10.5, -2.4],
    [5.5, -9],
  ])
    k.basalt(...q(r, u), 4, 1.3);
  // --- the hall of chains
  q = from(Z3);
  S.chainHall(k, Z3.x, Z3.z, 9.6);
  anvil(k, ...q(0, 9.4), 2.4);
  // --- the vein of gold
  q = from(J.sides[0]);
  S.hoard(k, ...q(0, 3.6));
  k.crystals(...q(-4, 4), '#ffd24a', [2.4, 1.6, 0.4], 7, 1.3);
  k.crystals(...q(4.2, 3.6), '#ffd24a', [2.4, 1.6, 0.4], 7, 1.1);
  // --- the smith's floor
  for (const [x, z, n, h] of [
    [-6.4, -6.8, 4, 1.4],
    [7.4, 1.6, 3, 1.0],
    [0.8, 8.8, 4, 1.2],
    [-10.4, 2.4, 3, 1.6],
    [9.6, -14.0, 5, 2.2],
  ])
    k.basalt(x, z, n, h);
  for (const [x, z] of [
    [-3.8, -9.6],
    [9.8, 3.4],
    [-13.6, 8],
    [5.6, 13.6],
  ])
    k.crystals(x, z, '#ff6a2a', [2.2, 0.75, 0.2], 6, k.rnd(0.8, 1.3));
  S.furnace(k, -12.0, -13.4, 0.75);
  anvil(k, -8.4, -13.0, 1);
  anvil(k, 3.2, -13.6, 1);
  for (let i = 0; i < 6; i++) {
    const a = -2.6 + i * 0.42,
      x = Math.cos(a) * (R + 0.8),
      z = Math.sin(a) * (R + 0.8);
    for (let j = 0; j < 12; j++)
      k.raw(part(new THREE.TorusGeometry(0.11, 0.032, 4, 8).rotateY(j % 2 ? 1.57 : 0), '#33343c', I).translate(x, 7.2 - j * 0.19, z), x, z);
  }
}
function anvil(k: Kit, x: number, z: number, s: number) {
  const I = { metal: 0.8 };
  k.add(
    merge([
      part(new THREE.BoxGeometry(0.5, 0.42, 0.5), '#5b4030', { pat: PAT.PLANK }).translate(0, 0.2, 0),
      part(new THREE.BoxGeometry(0.9, 0.26, 0.34), '#5a606c', I).translate(0, 0.6, 0),
      part(new THREE.ConeGeometry(0.15, 0.5, 8).rotateZ(-Math.PI / 2), '#5a606c', I).translate(0.66, 0.62, 0),
    ]),
    x,
    z,
    { ry: 0.6, s },
  );
  k.block(x, z, 0.6 * s);
}

export function buildAvgrunn(k: Kit, R: number) {
  const J = ROAD.avgrunn,
    [Z0, Z1, Z2, Z3] = J.zones,
    free = quiet(J);
  k.fill(-0.8, 1.4, 11, 2.7, (x, z) => k.rib(x, z, k.rnd(2.0, 4.2), k.R() * 6.28, '#2a2338', PAT.VOID, k.rnd(1.2, 1.9)), k.tall);
  k.fill(-1.4, 0.4, 24, 5, (x, z) => k.obelisk(x, z, k.rnd(2.2, 4.2), k.R() < 0.3 ? '#ff4a8a' : '#d05aff'), k.tall);
  k.fill(-4, -0.8, 90, 6, (x, z) => k.crystals(x, z, '#a04aff', [1.2, 0.35, 2.4], 6, k.rnd(0.7, 1.2)), free);
  k.fill(-30, 0, 12, 0.9, (x, z) => k.rock(x, z, 0.05 + k.R() * 0.13, false, '#2a2538', PAT.HIDE));
  k.fill(-30, -0.5, 95, 3, (x, z) => k.inst('peep', peep, x, z, { y: 0.1, ry: 0.5 + k.R() * 0.8, s: k.rnd(0.8, 1.7) }), free);
  k.fill(
    2.5,
    15,
    26,
    2.4,
    (x, z) => {
      const s = k.rnd(0.3, 1.5);
      k.inst(
        `shard${Math.floor(k.R() * 4)}`,
        () =>
          part(roughen(new THREE.IcosahedronGeometry(1, 2), 0.8, 1.2, k.R() * 90).scale(1.3, 0.6, 1), '#221d30', {
            pat: PAT.STONE,
            flat: true,
          }),
        x,
        z,
        { y: 5 + k.rnd(-0.8, edgeAt(x - 4, z - 4) < 2 ? 0.2 : 2.6), s, ry: k.R() * 6 },
      );
    },
    undefined,
    true,
  );
  lanes(J, (x, z, i) => k.obelisk(x, z, 1.1, i % 2 ? '#ff4a8a' : '#d05aff'), 3.3);
  // --- the last step
  let q = from(Z0);
  S.temple(k, ...q(0, 8.8), 0.785, '#d05aff', [1.3, 0.35, 2.4], '#2c2740');
  // --- the garden of eyes
  q = from(Z1);
  for (const [r, u, h] of [
    [-9, 7, 2.6],
    [-3.2, 10.6, 3.6],
    [4, 9.8, 2.9],
    [10, 5.4, 2.2],
    [-11.6, -2, 1.7],
    [11.4, -3.4, 1.6],
    [-7, -8, 1.2],
  ])
    S.eyeStatue(k, ...q(r, u), h, 0.785, r % 2 ? '#ff4a9a' : '#b46aff');
  // --- the bridge of bones
  q = from(Z2);
  S.brokenArch(k, ...q(-6, 8), 0.785);
  S.giantBones(k, ...q(5.6, 7), 0.785, 0.9, '#5a5068', '#ff4a9a', [2.2, 0.4, 1.6]);
  // --- the silence
  q = from(Z3);
  S.stones(k, Z3.x, Z3.z, 11.4, 13, '#d05aff', [1.3, 0.3, 2.3], '#2a2540');
  S.eyeStatue(k, ...q(0, 12), 5.4);
  // --- what was left behind
  q = from(J.sides[0]);
  S.hoard(k, ...q(0, 3.6), [2.0, 1.0, 1.4]);
  S.eyeStatue(k, ...q(-4.4, 4), 1.8);
  // --- under the eye
  for (const [x, z, h] of [
    [-5.4, -6.6, 1.4],
    [6.8, -5.2, 1.1],
    [-7.0, 6.0, 1.0],
    [5.2, 8.6, 0.9],
  ])
    k.obelisk(x, z, h, '#ff4a8a');
  for (const [x, z] of [
    [-12.4, 1],
    [12.6, -1.4],
    [0.4, 13.6],
    [-2.4, -14],
  ])
    k.crystals(x, z, '#a04aff', [1.2, 0.35, 2.4], 6, k.rnd(0.8, 1.2));
  void R;
}
const peep = () =>
  merge([
    part(new THREE.SphereGeometry(0.13, 10, 8), '#d8c8d8'),
    part(new THREE.SphereGeometry(0.07, 8, 6).translate(0.05, 0.05, 0.075), '#ff2a5a', { emis: 1.4 }),
  ]);
