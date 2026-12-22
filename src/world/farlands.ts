import * as F from './farsites';
import type { Kit } from './kit';
import * as S from './sites';
import { edgeAt, paveAt, trailAt } from './terrain';
import { drum, from, lanes, quiet, ROAD } from './wilds';
import { PAT } from '../engine/util';

type C3 = [number, number, number];
const FIRE: C3 = [2.9, 1.3, 0.4],
  ICE: C3 = [0.35, 1.1, 2.0],
  TEAL: C3 = [0.35, 1.8, 1.5],
  AMBER: C3 = [2.3, 1.25, 0.45],
  BOLT: C3 = [0.6, 1.2, 2.5];

/** The far lands: what lies past the bottom of the world. Boss arenas stay bare inside 12.5 m. */
export function buildFrost(k: Kit) {
  const J = ROAD.frost,
    [Z0, Z1, Z2, Z3] = J.zones,
    m = k.mobile,
    free = quiet(J);
  k.fill(1.2, 14, m ? 30 : 24, 2.2, (x, z) => F.pine(k, x, z, k.rnd(0.85, 1.5)), k.tall);
  k.fill(0.3, 7, 46, 3, (x, z) => F.iceSpikes(k, x, z, k.rnd(0.6, 1.3)), k.tall);
  k.fill(0.4, 10, 20, 1.6, (x, z) => k.rock(x, z, k.rnd(0.5, 1.3), true, '#7f93a8'));
  k.fill(-30, 0, 12, 0.8, (x, z) => k.rock(x, z, k.rnd(0.05, 0.17), false, '#8ea2b6'));
  k.fill(
    -3.4,
    0.6,
    75,
    4,
    (x, z) => (k.R() < 0.45 ? F.iceSpikes(k, x, z, k.rnd(0.35, 0.7)) : k.rock(x, z, k.rnd(0.5, 1.0), true, '#7f93a8')),
    free,
  );
  k.fill(-3, 4, 70, 3, (x, z) => k.bush(x, z, k.pick(['#5a7a78', '#a8584a', '#7f99a4']), k.rnd(0.3, 0.6)), free);
  lanes(J, (x, z, i) => (i % 3 ? k.lanternPost(x, z, FIRE, 2.4, '#ffb45a') : F.warden(k, x, z, 0.8)));
  // --- the snow gate
  let q = from(Z0);
  F.warden(k, ...q(-6, 7.4), 1.35);
  F.warden(k, ...q(6.4, 7), 1.35);
  S.cart(k, ...q(9.6, -1.5), 0.5);
  F.pine(k, ...q(-10.6, 2), 1.2);
  // --- the longhouses
  q = from(Z1);
  F.longhouse(k, ...q(-6.6, 8.6), 0.785);
  F.longhouse(k, ...q(6.4, 9.6), 0.6);
  S.camp(k, ...q(9.4, -3.4), '#8a3a34');
  S.banner(k, ...q(0, 7.4), '#a83a32', 3.4, 0.785);
  F.warden(k, ...q(-11, -1.5));
  // --- the glacier
  q = from(Z2);
  for (const [r, u, s] of [
    [-8.8, 7.6, 2.3],
    [-3, 11, 2.8],
    [4.4, 10.4, 2.4],
    [10.2, 6, 2.0],
    [-11.6, 0, 1.6],
    [11.4, -1.6, 1.4],
  ])
    F.iceSpikes(k, ...q(r, u), s, s > 1.9);
  S.giantBones(k, ...q(-8.6, -6), 0.785, 0.6, '#c4d2dc', '#7fe0ff', ICE);
  // --- the frozen giant
  q = from(Z3);
  F.frozenGiant(k, ...q(-1.6, 8.4), 0.785, 1.25);
  F.iceSpikes(k, ...q(-9.4, 4), 1.5, true);
  F.iceSpikes(k, ...q(10.4, 3), 1.6);
  F.iceSpikes(k, ...q(11, -3.4), 1.2);
  F.warden(k, ...q(-11.4, -2));
  // --- the bear's den
  q = from(J.sides[0]);
  S.hoard(k, ...q(0, 3.6), FIRE);
  k.rock(...q(-4.6, 4.6), 1.9, true, '#7f93a8');
  k.rock(...q(4.8, 4.2), 1.7, true, '#7f93a8');
  F.warden(k, ...q(-5.6, -1), 0.8);
  // --- the giant's yard
  ring(k, 6, 15.4, 0.4, (x, z, i) => (i % 2 ? F.iceSpikes(k, x, z, 1.1, true) : F.warden(k, x, z)));
  rubble(k, '#7f93a8');
}

export function buildHav(k: Kit) {
  const J = ROAD.hav,
    [Z0, Z1, Z2, Z3] = J.zones,
    m = k.mobile,
    free = quiet(J),
    W = '#9db0aa';
  k.fill(1, 12, m ? 26 : 20, 2.1, (x, z) => k.rock(x, z, k.rnd(0.7, 2.0), true, k.pick(['#4f6f70', '#5f7f7a', '#466468'])), k.tall);
  k.fill(0.4, 8, m ? 21 : 17, 1.4, (x, z) => F.coral(k, x, z, k.rnd(0.8, 1.9)), k.tall);
  k.fill(0.8, 10, 34, 3, (x, z) => k.pillar(x, z, k.rnd(2.2, 5.5), k.rnd(-0.12, 0.12), W), k.tall);
  k.fill(-2.5, 7, m ? 16 : 12, 0.9, (x, z) => F.kelp(k, x, z, k.rnd(0.7, 1.4)), free);
  k.fill(-3.4, 0.4, 42, 2.4, (x, z) => F.coral(k, x, z, k.rnd(0.45, 0.85)), free);
  k.fill(-30, 0, 13, 0.8, (x, z) => k.rock(x, z, k.rnd(0.05, 0.14), false, '#a8b0a0'));
  k.fill(
    -30,
    -1,
    70,
    3,
    (x, z) => F.coral(k, x, z, k.rnd(0.22, 0.4)),
    (x, z) => trailAt(x, z) > 2 && paveAt(x, z) < 0.4,
  );
  lanes(J, (x, z, i) => (i % 3 ? k.lanternPost(x, z, TEAL, 2.3, '#7affe0') : k.pillar(x, z, 1.4, 0.06, W)));
  // --- the shore of wrecks
  let q = from(Z0);
  F.wreck(k, ...q(-3.4, 8.8), 0.9, 1.15);
  F.anchor(k, ...q(7.6, 5.4), 0.4, 1.2);
  F.anchor(k, ...q(-10.4, -4), 1.2);
  for (const [r, u] of [
    [9.6, 1.4],
    [10.4, 0.2],
  ])
    F.coral(k, ...q(r, u), 1.4);
  // --- the coral garden
  q = from(Z1);
  for (const [r, u, s] of [
    [-11.4, 4.2, 2.4],
    [-4, 10.8, 2.9],
    [3, 11, 2.6],
    [9, 7.4, 2.4],
    [-11.4, 0.6, 1.9],
    [11.4, -1, 1.9],
  ])
    F.coral(k, ...q(r, u), s);
  F.clam(k, ...q(0.4, 7.4), 0.785, 0.95);
  // --- the sea king's hall
  q = from(Z2);
  F.seaKing(k, ...q(0, 8.8), 0.785, W, 1.25);
  for (const [r, u, h] of [
    [-6.4, 7.6, 4.2],
    [6.4, 7.6, 3.4],
    [-11, 3.4, 2.6],
    [11, 3.4, 4],
    [-11, -4, 1.1],
    [11, -4.4, 0.8],
  ])
    k.pillar(...q(r, u), h, k.rnd(-0.05, 0.05), W);
  // --- the well of pearls
  q = from(Z3);
  F.clam(k, ...q(-6.4, 6.8), 0.785, 1.35);
  S.temple(k, ...q(7.4, 9.4), 0.785, '#7affe0', TEAL, W);
  F.clam(k, ...q(-11, 0.6), 1.2, 0.7);
  F.clam(k, ...q(11.4, -5), 0.4, 0.7);
  // --- the skipper's cabin
  q = from(J.sides[0]);
  S.hoard(k, ...q(0, 3.6), TEAL);
  F.anchor(k, ...q(-4.8, 3), 0.7);
  F.coral(k, ...q(4.8, 3.6), 1.7, '#e8607a');
  // --- where it holds the sea
  ring(k, 8, 15.6, 0.2, (x, z, i) => (i % 2 ? F.coral(k, x, z, 1.7) : k.pillar(x, z, [2.8, 0.9, 3.4, 1.4][(i / 2) % 4], 0.05, W)));
  for (const a of [1.1, 3.9]) k.lamp(Math.cos(a) * 14, 1.8, Math.sin(a) * 14, 7, TEAL, 0.04);
  rubble(k, W);
}

export function buildSand(k: Kit) {
  const J = ROAD.sand,
    [Z0, Z1, Z2, Z3] = J.zones,
    m = k.mobile,
    free = quiet(J),
    C = '#b8905a';
  k.fill(1, 13, m ? 36 : 28, 2.4, (x, z) => k.rock(x, z, k.rnd(0.8, 2.3), true, k.pick(['#b08450', '#c09258', '#9a7244'])), k.tall);
  k.fill(0.8, 10, 40, 3, (x, z) => F.cactus(k, x, z, k.rnd(0.8, 1.5)), k.tall);
  k.fill(1.4, 11, 80, 4, (x, z) => F.palm(k, x, z, k.rnd(0.9, 1.25)), k.tall);
  k.fill(1, 9, 90, 6, (x, z) => F.needle(k, x, z, k.rnd(2.2, 4.2), '#4ae0d0', k.R() < 0.5), k.tall);
  k.fill(-30, 0, 12, 0.8, (x, z) => k.rock(x, z, k.rnd(0.05, 0.14), false, C));
  k.fill(-3.2, 0.4, 60, 3.4, (x, z) => (k.R() < 0.4 ? F.cactus(k, x, z, k.rnd(0.5, 0.8)) : k.rock(x, z, k.rnd(0.5, 1.0), true, C)), free);
  k.fill(-2.6, 3, 60, 2.4, (x, z) => F.urn(k, x, z, k.rnd(0.7, 1.1)), free);
  k.fill(-3, 5, 34, 1.6, (x, z) => k.fern(x, z, k.pick(['#a8944a', '#8a8a40', '#c0a058']), k.rnd(0.6, 1.1)), free);
  lanes(J, (x, z, i) => (i % 3 ? k.lanternPost(x, z, AMBER, 2.3, '#ffcf6a') : F.needle(k, x, z, 1.7)), 3.4);
  // --- the caravan camp
  let q = from(Z0);
  S.camp(k, ...q(-6.4, 6.4), '#b8483a');
  S.camp(k, ...q(5.8, 8.4), '#2f8f9a');
  S.cart(k, ...q(10.2, 0.6), 1.2);
  F.palm(k, ...q(-11, 1), 1.2);
  for (let i = 0; i < 6; i++) F.urn(k, ...q(0.4 + (i % 3) * 0.75, 8.4 + Math.floor(i / 3) * 0.7), k.rnd(0.9, 1.2));
  // --- the oasis
  q = from(Z1);
  S.lilies(k, ...q(-1, 6.5), 5.5, 34, '#ffd0e4');
  for (const [r, u, s] of [
    [-10.4, 6, 1.25],
    [-8.4, 9.6, 1.4],
    [-2.2, 12.6, 1.5],
    [4, 12, 1.35],
    [9.4, 7.4, 1.3],
    [11.4, 3, 1.1],
    [-12, -2, 1.1],
  ])
    F.palm(k, ...q(r, u), s);
  // --- the gaze of the sphinx
  q = from(Z2);
  F.sphinx(k, ...q(-0.4, 8.4), 0.62, 1.15);
  F.needle(k, ...q(-9, 5.6), 5.4);
  F.needle(k, ...q(8.4, 6.6), 5.4);
  F.needle(k, ...q(11, -4), 2.6, '#4ae0d0', true);
  drum(k, ...q(-10.4, -4), 0.4, C);
  // --- the hall of coffins
  q = from(Z3);
  F.pylon(k, ...q(0, 9.4), 0.785, 1.2);
  for (const [r, u, o] of [
    [-8.6, 6.4, 0],
    [-10.6, 1.6, 1],
    [8.6, 6.4, 1],
    [10.6, 1.6, 0],
    [-9.8, -4.4, 0],
    [9.8, -4.4, 1],
  ])
    F.sarcophagus(k, ...q(r, u), 0.785, !!o);
  // --- the robbers' hole
  q = from(J.sides[0]);
  S.hoard(k, ...q(0, 3.6), AMBER);
  F.sarcophagus(k, ...q(-4.6, 2.6), 0.5, true);
  for (let i = 0; i < 4; i++) F.urn(k, ...q(4 + (i % 2) * 0.8, 2.4 + Math.floor(i / 2) * 0.8));
  // --- the pit
  ring(k, 6, 15.6, 0.5, (x, z, i) =>
    i % 2 ? k.pillar(x, z, [1.2, 2.8, 0.8][(i - 1) / 2], 0.05, C) : F.needle(k, x, z, 3.2, '#4ae0d0', i === 2),
  );
  rubble(k, C);
}

export function buildStorm(k: Kit) {
  const J = ROAD.storm,
    [Z0, Z1, Z2, Z3] = J.zones,
    free = quiet(J),
    C = '#929cae';
  k.fill(-0.9, 1.2, 9, 2.0, (x, z) => k.rock(x, z, k.rnd(0.8, 1.9), true, k.pick(['#5f6878', '#6c7686', '#525b6a'])), k.tall);
  k.fill(-1.4, 0.4, 34, 4, (x, z) => k.pillar(x, z, k.rnd(1.6, 4.6), k.rnd(-0.08, 0.08), C), k.tall);
  k.fill(-3.4, -0.8, 60, 4, (x, z) => k.rock(x, z, k.rnd(0.5, 1.0), true, '#6c7686'), free);
  k.fill(-4, -0.6, 44, 2.4, (x, z) => k.bush(x, z, k.pick(['#4a6460', '#5c7068', '#6a6a88']), k.rnd(0.3, 0.55)), free);
  k.fill(-30, 0, 12, 0.8, (x, z) => k.rock(x, z, k.rnd(0.05, 0.14), false, '#7a8494'));
  k.fill(
    3,
    16,
    34,
    2.8,
    (x, z) => F.floater(k, x, z, 3.6 + k.rnd(-1.2, edgeAt(x - 4, z - 4) < 2 ? 0.2 : 2.6), k.rnd(0.5, 1.9)),
    undefined,
    true,
  );
  lanes(J, (x, z, i) => (i % 3 ? k.lanternPost(x, z, BOLT, 2.3, '#a8d0ff') : F.stormRod(k, x, z, 3)));
  // --- the way up
  let q = from(Z0);
  k.arch(...q(0, 8.6), 0.785, '#8fc4ff', C, 1.15);
  k.block(...q(0, 8.6), 2.1);
  F.flags(k, q(-10, 5), q(-3.4, 8.8));
  F.flags(k, q(3.4, 8.8), q(10, 5));
  // --- the windmills
  q = from(Z1);
  F.windVane(k, ...q(-7.4, 7.4), 5);
  F.windVane(k, ...q(5.4, 11.4), 6.2);
  F.windVane(k, ...q(10.6, 5), 4.6);
  F.flags(k, q(-11.8, 2), q(-9.8, -5));
  F.flags(k, q(11.8, 1), q(10, -5.6));
  // --- the dragon's nest
  q = from(Z2);
  F.dragonNest(k, ...q(0, 8.2), 1.15);
  S.giantBones(k, ...q(-9, 3.6), 0.785, 0.6, '#b8b8b0', '#8fc4ff', BOLT);
  F.stormRod(k, ...q(9, 5), 4.4);
  // --- the temple of the sky
  q = from(Z3);
  S.temple(k, ...q(0, 9.6), 0.785, '#8fc4ff', BOLT, '#a8b2c4');
  F.stormRod(k, ...q(-9.4, 6), 5);
  F.stormRod(k, ...q(9.4, 6), 5);
  k.pillar(...q(-11.6, -1), 3.2, 0.04, C);
  k.pillar(...q(11.6, -1), 1.3, 0.05, C);
  drum(k, ...q(10.6, -5.6), 0.3, C);
  // --- the bell ringer's ledge
  q = from(J.sides[0]);
  S.hoard(k, ...q(0, 3.6), BOLT);
  F.windVane(k, ...q(-4.8, 3.4), 3.6);
  F.flags(k, q(3.4, 4.8), q(6, -0.6), 2.6);
  // --- the summit
  ring(k, 6, 15.8, 0.3, (x, z, i) => k.pillar(x, z, [3.4, 1.0, 2.6, 0.8, 3.0, 1.4][i], 0.04, C));
  rubble(k, '#6c7686');
}

export function buildKrone(k: Kit) {
  const J = ROAD.krone,
    [Z0, Z1, Z2, Z3] = J.zones,
    free = quiet(J),
    C = '#4a4452';
  let n = 0;
  k.fill(
    -0.9,
    0.7,
    13,
    3.1,
    (x, z) => (n++ % 3 ? F.kingsPillar(k, x, z, k.rnd(3.4, 5.4), k.R() < 0.7) : F.glassWall(k, x, z, 0.785, n)),
    k.tall,
  );
  k.fill(-1.2, 1.2, 11, 1.7, (x, z) => k.rock(x, z, k.rnd(0.5, 1.2), true, C, PAT.MARBLE), k.tall);
  k.fill(-3.2, -0.8, 90, 5, (x, z) => F.armour(k, x, z, 0.785 + k.rnd(-0.4, 0.4)), free);
  k.fill(-30, 0, 16, 0.9, (x, z) => k.rock(x, z, k.rnd(0.05, 0.13), false, '#5a5260'));
  k.fill(3, 15, 34, 2.8, (x, z) => k.rock(x, z, k.rnd(0.5, 1.4), false, C, PAT.BRICK), undefined, true);
  lanes(J, (x, z, i) => (i % 3 ? F.candelabra(k, x, z) : F.armour(k, x, z, 0.785)), 3.1);
  // --- the forecourt
  let q = from(Z0);
  F.glassWall(k, ...q(-5.6, 9), 0.785, 0);
  F.glassWall(k, ...q(5.6, 9), 0.785, 1);
  S.banner(k, ...q(0, 9), '#8a1f2a', 4.2, 0.785);
  for (const r of [-10.8, 10.8]) for (const u of [3.6, -3]) F.armour(k, ...q(r, u), 0.785);
  // --- the feast
  q = from(Z1);
  F.feast(k, ...q(-5.4, 7.2), 0.785);
  F.feast(k, ...q(4.6, 8.6), 0.785);
  F.feast(k, ...q(11.2, 2.6), 2.356, 5);
  F.chandelier(k, ...q(-10.2, 2.2), 1);
  F.candelabra(k, ...q(-0.4, 6.6));
  // --- the gallery of mirrors
  q = from(Z2);
  for (const [r, u] of [
    [-9.6, 5.4],
    [-5.4, 8.8],
    [0, 10],
    [5.4, 8.8],
    [-10.4, -5.6],
    [-11.6, 0],
    [11.6, 0],
  ])
    F.mirror(k, ...q(r, u), 0.785 + r * 0.045);
  // --- the throne room
  q = from(Z3);
  F.throne(k, ...q(0, 9), 0.785, 1.25);
  for (const r of [-1, 1]) {
    S.banner(k, ...q(r * 5.6, 9.6), '#8a1f2a', 4.4, 0.785);
    F.candelabra(k, ...(r > 0 ? q(4.4, 6.4) : q(-10.4, 3.8)));
    F.kingsPillar(k, ...q(r * 9.4, 7), 5.2);
    F.kingsPillar(k, ...q(r * 12.4, 0.6), 4.8);
    F.armour(k, ...q(r * 11.8, -4), 0.785);
  }
  // --- the treasury
  q = from(J.sides[0]);
  S.hoard(k, ...q(0, 3.6), AMBER);
  S.hoard(k, ...q(-4.2, 1.4), AMBER);
  F.armour(k, ...q(4.6, 3), 0.785);
  // --- where he sits
  ring(k, 8, 15.7, 0.4, (x, z, i) => (i % 2 ? F.candelabra(k, x, z) : F.kingsPillar(k, x, z, [4.6, 1.2, 4.2, 0.9][i / 2], i % 4 === 0)));
  rubble(k, C);
}

/** Things around a boss arena, near the edge, never on the road in. */
function ring(k: Kit, n: number, r: number, a0: number, fn: (x: number, z: number, i: number) => void) {
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * 6.283;
    let x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (trailAt(x, z) < 3) {
      x = Math.cos(a + 0.24) * r;
      z = Math.sin(a + 0.24) * r;
    }
    if (trailAt(x, z) > 2.4) fn(x, z, i);
  }
}
const rubble = (k: Kit, col: string) =>
  k.fill(
    -5.4,
    -1.4,
    26,
    2.2,
    (x, z) => k.rock(x, z, k.rnd(0.3, 0.6), true, col),
    (x, z) => {
      const d = Math.hypot(x, z);
      return d > 13 && d < 17.4 && trailAt(x, z) > 3;
    },
  );
