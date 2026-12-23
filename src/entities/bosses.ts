import { shaded, type HazCol } from '../combat/hazards';
import { angDiff, clamp, pick, rnd } from '../engine/util';
import { aim, air, BOSS, D, ENEMIES, lob, type Arena, type Brain, type Enemy, type HeroRef, type PropRef } from './enemy';

const adds = (w: Arena) => w.enemies.filter((o) => !o.def.boss && o.kind !== 'core').length;
const spot = (w: Arena, a: number, d: number) => {
  const x = Math.sin(a) * d,
    z = Math.cos(a) * d;
  return { x, z };
};
/** Fan of circles that walks outwards from the boss. */
const crawl = (e: Enemy, w: Arena, a: number, n: number, r: number, c: HazCol, from = 2.2, step = 1.5) => {
  for (let k = 0; k < n; k++) {
    const d = from + k * step;
    w.cast({
      k: 'circle',
      src: e.id,
      x: e.pos.x + Math.sin(a) * d,
      z: e.pos.z + Math.cos(a) * d,
      r,
      d: 0.65 + k * 0.12,
      dmg: e.dmg * 0.9,
      c,
    });
  }
};
const under = function* (e: Enemy, w: Arena, n: number, gap: number, r: number, c: HazCol, d = 0.8): Brain {
  for (let i = 0; i < n; i++) {
    for (const h of w.heroes)
      w.cast({ k: 'circle', src: e.id, x: h.pos.x + h.vel.x * 0.25, z: h.pos.z + h.vel.z * 0.25, r, d, dmg: e.dmg * 0.8, c });
    yield gap;
  }
};
const summon = (e: Enemy, w: Arena, kinds: string[], n: number, r = 2.6) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + rnd(0.5),
      x = e.pos.x + Math.sin(a) * r,
      z = e.pos.z + Math.cos(a) * r;
    w.spawn(pick(kinds), x, z, { scale: 0.85, fx: x + Math.sin(a), fz: z + Math.cos(a) });
  }
  w.sound('summon', 0.7);
};
const solved = (e: Enemy, w: Arena, t: number, txt: string) => {
  e.phase++;
  e.shield = 0;
  e.x = [];
  w.say(txt, '#ffe08a');
  w.stagger(e, t);
};

/** What a riddle gives back: seconds the boss lies open, or nothing if it went wrong. */
type Riddle = Generator<number | void, number | void, void>;
/**
 * A riddle against the clock. The boss can be hurt all the while, though he guards himself. Solve it and he lies open.
 * Leave it, and it costs everyone dearly: a blow nothing but standing up again helps against, and an angrier boss from then on.
 */
function* trial(
  e: Enemy,
  w: Arena,
  T: number,
  goal: string,
  won: string,
  lost: string,
  c: HazCol,
  body: Riddle,
  clean?: () => void,
): Brain {
  e.shield = 99;
  w.trial(goal, T, e.fury);
  // By the clock on the wall, not the boss's own, which runs slow when he is chilled
  const t0 = e.born;
  let open: number | void = 0;
  while (e.born - t0 < T) {
    const r = body.next();
    if (r.done) {
      open = r.value;
      break;
    }
    yield r.value;
  }
  clean?.();
  e.hidden = false;
  e.ghost = 0;
  e.halt();
  if (open) {
    w.trial('', 0, e.fury);
    solved(e, w, open, won);
    return;
  }
  e.phase++;
  e.fury++;
  w.trial('', 0, e.fury);
  w.cancel(e.id);
  w.say(lost, '#ff6a5a');
  w.sound('b_roar', 1, 0.45);
  e.act('roar', 1.5);
  w.cast({ k: 'gale', src: 0, x: 0, z: 0, r: w.map.R + 1, d: 1.5, dmg: 1, sure: BOSS.toll, c, kb: 12, safe: [] });
  yield 1.6;
  e.hp = Math.min(e.max, e.hp + e.max * BOSS.heal);
  e.x = [];
  e.shield = 0;
  yield 0.6;
}

// ------------------------------------------------------------------ 1. The Slime King eats his own
function* king(e: Enemy, w: Arena): Brain {
  if (e.due) {
    yield* trial(
      e,
      w,
      24,
      'Kill the core slimes before the King eats them',
      'Empty belly! The King is stunned.',
      'The King is full, and furious!',
      'goo',
      feast(e, w),
      () => w.enemies.forEach((o) => o.kind === 'core' && (o.hp = 0)),
    );
    return;
  }
  const h = e.target(w);
  if (!h) {
    yield 0.4;
    return;
  }
  const p = e.phase,
    r = Math.random(),
    hot = 1 - p * 0.1;
  if (r < 0.46) {
    e.act('squash', 0.55 * hot);
    yield* aim(e, w, 0.55 * hot);
    const T = 0.85,
      x = h.pos.x + h.vel.x * 0.4,
      z = h.pos.z + h.vel.z * 0.4;
    w.cast({ k: 'circle', src: e.id, x, z, r: 2.4, d: T, dmg: e.dmg, c: 'goo', kb: 12 });
    e.leap(x, z, T);
    w.sound('b_hop', 0.7, 0.5);
    yield* air(e);
    for (let i = 0; i <= Math.min(1, p); i++)
      w.cast({ k: 'ring', src: e.id, x: e.pos.x, z: e.pos.z, r: 7 + p, sp: 6.5, d: i * 0.55, dmg: e.dmg * 0.6, c: 'goo' });
    yield 0.9 * hot;
  } else if (r < 0.7) {
    e.act('squash', 0.5);
    yield* aim(e, w, 0.5);
    const n = 5 + p * 2;
    for (let i = 0; i < n; i++) {
      const t = pick(w.heroes) ?? h;
      lob(e, w, t.pos.x + rnd(-2.6, 2.6) * (i ? 1 : 0), t.pos.z + rnd(-2.6, 2.6) * (i ? 1 : 0), rnd(0.9, 1.3), 1.15, { c: 'goo' }, 0.7);
    }
    w.sound('b_spit', 1, 0.6);
    yield 1.1 * hot;
  } else if (r < 0.84 && adds(w) < 3 + w.n * 2) {
    e.act('squash', 0.6);
    yield 0.6;
    summon(e, w, ['green', 'pink'], 2 + w.n + (p > 1 ? 1 : 0));
    yield 0.9;
  } else
    for (let i = 0; i < 3; i++) {
      const t = e.target(w);
      if (!t) break;
      e.act('squash', 0.24);
      yield* aim(e, w, 0.24);
      const a = e.ang(t.pos),
        L = Math.min(3.8, e.dist(t.pos) + 0.5),
        x = e.pos.x + Math.sin(a) * L,
        z = e.pos.z + Math.cos(a) * L;
      w.cast({ k: 'circle', src: e.id, x, z, r: 1.8, d: 0.55, dmg: e.dmg * 0.8, c: 'goo' });
      e.leap(x, z, 0.55);
      w.sound('b_hop', 0.6, 0.6);
      yield* air(e);
      yield 0.18;
    }
}
function* feast(e: Enemy, w: Arena): Riddle {
  w.say('The King is hungry! Kill the core slimes before he swallows them.', '#ffb84a');
  e.act('squash', 0.5);
  w.sound('b_roar', 0.9, 0.7);
  yield 0.5;
  e.leap(0, 0, 1);
  yield* air(e);
  w.cast({ k: 'ring', src: e.id, x: 0, z: 0, r: 6, sp: 7, dmg: e.dmg * 0.5, c: 'goo' });
  const n = 3 + w.n + (e.phase > 1 ? 1 : 0);
  let left = n,
    eaten = 0;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + rnd(-0.2, 0.2),
      s = spot(w, a, w.map.R - 2);
    w.spawn('core', s.x, s.z, { drop: false });
  }
  yield 0.4;
  for (let t = 0; t < 99 && left > 0; t += e.dt) {
    if (e.at > 0.9) e.act('squash', 0.5);
    for (const c of w.enemies.filter((o) => o.kind === 'core' && !o.dead))
      if (e.dist(c.pos) < e.r + 0.55 && !c.air) {
        eaten++;
        e.hp = Math.min(e.max, e.hp + e.max * 0.035);
        c.hp = 0;
        c.by.eat = 1;
        w.sound('b_gulp', 0.9);
        e.body.flash(0.6);
      }
    left = w.enemies.filter((o) => o.kind === 'core' && !o.dead).length;
    yield;
  }
  return eaten === 0 ? 6 : eaten < n / 2 ? 3 : 0;
}

// ------------------------------------------------------------------ 2. The Spore Mother and her lanterns
function* mother(e: Enemy, w: Arena): Brain {
  if (e.due) {
    yield* trial(
      e,
      w,
      30 + w.n,
      'Strike the lanterns in the order they lit up',
      'The light tears the spores off her!',
      'Darkness falls. Her spores burst!',
      'poison',
      lanterns(e, w),
      () => w.dropProps('lantern'),
    );
    return;
  }
  const h = e.target(w);
  if (!h) {
    yield 0.4;
    return;
  }
  const p = e.phase,
    r = Math.random();
  yield* aim(e, w, 0.3);
  if (e.dist(h.pos) < 3.9 && r < 0.55) {
    e.act('atk', 0.85);
    w.cast({ k: 'cone', src: e.id, x: e.pos.x, z: e.pos.z, a: e.ang(h.pos), arc: 1.25, r: 4.4, d: 0.85, dmg: e.dmg, c: 'poison', kb: 12 });
    w.sound('b_growl', 0.7, 0.5);
    yield 1.5 - p * 0.15;
  } else if (r < 0.4) {
    e.act('cast', 0.7);
    yield 0.7;
    const n = 5 + p * 2 + w.n;
    for (let i = 0; i < n; i++) {
      const t = pick(w.heroes) ?? h,
        far = i % 2;
      lob(
        e,
        w,
        t.pos.x + rnd(-4, 4) * far + t.vel.x * 0.5,
        t.pos.z + rnd(-4, 4) * far + t.vel.z * 0.5,
        rnd(1, 1.35),
        1.2,
        i % 3 ? { c: 'poison' } : { c: 'poison', pool: 'poison', pd: 4 },
        0.75,
      );
      w.sound('b_spit', 0.5, 0.6);
      yield 0.14;
    }
    yield 1.2 - p * 0.15;
  } else if (r < 0.75) {
    e.act('atk', 0.6);
    yield 0.45;
    const n = 1 + p,
      a = e.ang(h.pos);
    for (let i = 0; i < n; i++) crawl(e, w, a + (i - (n - 1) / 2) * 0.5, 8, 0.95, 'poison');
    w.sound('b_rumble', 0.6);
    yield 1.9 - p * 0.2;
  } else if (adds(w) < 3 + w.n * 2) {
    e.act('cast', 0.6);
    yield 0.6;
    summon(e, w, ['sporeling', 'sporeling', 'frog'], 2 + w.n, 3.2);
    yield 1;
  } else {
    e.act('cast', 0.6);
    yield 0.6;
    for (let i = 0; i < 2; i++)
      w.cast({ k: 'ring', src: e.id, x: e.pos.x, z: e.pos.z, r: 15, sp: 6.8, d: i * 0.7, dmg: e.dmg * 0.6, c: 'poison' });
    yield 1.6;
  }
}
function* lanterns(e: Enemy, w: Arena): Riddle {
  w.say('Remember the order the lanterns light up, then strike them in that order.', '#c77bff');
  w.sound('b_roar', 0.8, 0.6);
  const n = Math.min(6, 3 + (e.phase > 0 ? 1 : 0) + (w.n > 2 ? 1 : 0)),
    ps: PropRef[] = [],
    a0 = rnd(6.28);
  for (let i = 0; i < n; i++) {
    const s = spot(w, a0 + (i / n) * 6.283, 5.6 + (i % 2) * 1.6),
      dx = s.x - e.pos.x,
      dz = s.z - e.pos.z,
      d = Math.hypot(dx, dz),
      k = d < 3.6 ? 3.6 / d : 1;
    ps.push(w.addProp('lantern', e.pos.x + dx * k, e.pos.z + dz * k));
  }
  const order = ps.map((_, i) => i).sort(() => Math.random() - 0.5);
  yield 0.9;
  for (;;) {
    for (const [k, i] of order.entries()) {
      w.setProp(ps[i].id, 2);
      w.sound('chime', 0.8, 0.8 + k * 0.18);
      yield 0.62;
      w.setProp(ps[i].id, 0);
      yield 0.14;
    }
    const seen = ps.map((q) => q.hits);
    let next = 0,
      bad = false,
      slips = 0,
      calm = 0,
      t = 0,
      th = 2;
    while (next < n && !bad && t < 20) {
      t += e.dt;
      th -= e.dt;
      if (th <= 0) {
        th = 2.6 - e.phase * 0.3;
        const h = pick(w.heroes);
        if (h) {
          e.act('cast', 0.4);
          lob(e, w, h.pos.x + rnd(-1, 1), h.pos.z + rnd(-1, 1), 1.2, 1.1, { c: 'poison' }, 0.5);
        }
      }
      // Bolts and blasts often clip a neighbour, so the right lantern wins, rests the others for a moment, and one slip is forgiven.
      calm -= e.dt;
      const hit = ps.map((q, i) => q.hits > seen[i]);
      ps.forEach((q, i) => (seen[i] = q.hits));
      if (next < n && hit[order[next]]) {
        w.setProp(ps[order[next]].id, 1);
        w.sound('chime', 1, 0.8 + next * 0.18);
        next++;
        calm = 0.6;
      } else if (calm <= 0 && hit.some((h, i) => h && ps[i].s !== 1)) {
        calm = 0.6;
        if (slips++) bad = true;
        else {
          w.sound('wrong', 0.5, 1.3);
          w.say('Not that one! One more mistake and they start over.', '#ffb84a');
        }
      }
      yield;
    }
    if (next >= n) break;
    for (const q of ps) w.setProp(q.id, 3);
    w.sound('wrong', 0.9);
    if (bad)
      for (const h of w.heroes) w.cast({ k: 'circle', src: e.id, x: h.pos.x, z: h.pos.z, r: 1.6, d: 0.95, dmg: e.dmg * 0.7, c: 'poison' });
    w.say(bad ? 'Wrong lantern. Watch again.' : 'Watch again.', '#ff8a7a');
    yield 1.1;
    for (const q of ps) w.setProp(q.id, 0);
    yield 0.35;
  }
  yield 0.35;
  return 6;
}

// ------------------------------------------------------------------ 3. The Bell Ringer
function* bell(e: Enemy, w: Arena): Brain {
  if (e.due) {
    yield* trial(
      e,
      w,
      24,
      'Hide behind a gravestone when the bell tolls',
      'The bell cracks!',
      'The last toll shakes the graveyard!',
      'soul',
      toll(e, w),
      () => w.dropProps('grave'),
    );
    return;
  }
  const h = e.target(w);
  if (!h) {
    yield 0.4;
    return;
  }
  const p = e.phase,
    r = Math.random();
  for (let t = 0; t < 0.9 - p * 0.12 && e.dist(h.pos) > 2.8; t += e.dt) {
    e.look(h.pos.x, h.pos.z);
    e.go(e.ang(h.pos), 1);
    yield;
  }
  e.halt();
  yield* aim(e, w, 0.15);
  if (r < 0.34 || (e.dist(h.pos) < 3.2 && r < 0.55)) {
    for (let i = 0; i < (p > 1 ? 2 : 1); i++) {
      const T = 0.8 - i * 0.2;
      e.act('atk', T);
      w.cast({ k: 'cone', src: e.id, x: e.pos.x, z: e.pos.z, a: e.ang(h.pos), arc: 1.15, r: 4.1, d: T, dmg: e.dmg, c: 'soul', kb: 10 });
      yield T;
      w.sound('b_bell', 0.4, 1.6);
      yield 0.45;
    }
    yield 0.5;
  } else if (r < 0.62) {
    e.act('cast', 0.7);
    yield 0.7;
    const n = 2 + p;
    for (let i = 0; i < n; i++)
      w.cast({ k: 'ring', src: e.id, x: e.pos.x, z: e.pos.z, r: 15, sp: 6.6, d: i * 0.62, dmg: e.dmg * 0.65, c: 'soul' });
    w.sound('b_bell', 0.6, 1.2);
    yield 0.8 + n * 0.5;
  } else if (r < 0.84) {
    e.act('cast', 0.5);
    yield 0.4;
    yield* under(e, w, 4 + p, 0.42, 1.15, 'soul');
    yield 0.7;
  } else if (adds(w) < 3 + w.n * 2) {
    e.act('cast', 0.6);
    yield 0.6;
    summon(e, w, ['bones', 'bones', 'hound'], 1 + w.n + (p > 1 ? 1 : 0), 3.4);
    yield 0.9;
  }
}
function* toll(e: Enemy, w: Arena): Riddle {
  w.say('The bell is raised. Hide behind a gravestone!', '#8fb8ff');
  w.sound('b_growl', 0.8, 0.5);
  for (let t = 0; t < 4 && Math.hypot(e.pos.x, e.pos.z) > 0.4; t += e.dt) {
    e.go(e.ang({ x: 0, z: 0 }), 2.6);
    yield;
  }
  e.halt();
  for (;;) {
    const n = 3 + Math.min(3, w.n),
      a0 = rnd(6.28),
      gs = Array.from({ length: n }, (_, i) => {
        const s = spot(w, a0 + (i / n) * 6.283, rnd(5.4, 7.2));
        return w.addProp('grave', s.x, s.z);
      });
    yield 1.1;
    let clean = 0;
    for (let k = 0; k < 2; k++) {
      const alive = gs.filter((g) => !g.s),
        d = 2.9 - e.phase * 0.25 + (k ? 0.3 : 0),
        h = {
          k: 'toll' as const,
          src: e.id,
          x: e.pos.x,
          z: e.pos.z,
          r: w.map.R + 1,
          d,
          dmg: 0,
          c: 'soul' as const,
          kb: 14,
          safe: alive.map((g) => [g.pos.x, g.pos.z, 1.05] as [number, number, number]),
        };
      e.act('toll', d);
      w.cast({ ...h, dmg: e.dmg * 2.6 });
      w.sound('b_charge', 0.8, 0.5);
      yield d;
      if (w.heroes.length && w.heroes.every((q) => shaded(h, q.pos.x, q.pos.z))) clean++;
      for (const g of alive)
        if (w.heroes.some((q) => shaded({ ...h, safe: [[g.pos.x, g.pos.z, 1.05]] }, q.pos.x, q.pos.z)) && alive.length > 2)
          w.setProp(g.id, 1);
      yield 0.7;
    }
    w.dropProps('grave');
    if (clean) {
      return clean > 1 ? 6 : 3.5;
    }
    w.say('The toll found you. He raises the bell again.', '#ff8a7a');
    yield 1.2;
  }
}

// ------------------------------------------------------------------ 4. The Molten Smith
function* smith(e: Enemy, w: Arena): Brain {
  if (e.due) {
    yield* trial(
      e,
      w,
      w.n > 2 || e.phase > 1 ? 34 : 26,
      'Make him charge into a water basin',
      'The steel cracks in the water!',
      'The heat bursts out of him!',
      'fire',
      quench(e, w),
      () => w.dropProps('basin'),
    );
    return;
  }
  const h = e.target(w);
  if (!h) {
    yield 0.4;
    return;
  }
  const p = e.phase,
    r = Math.random();
  for (let t = 0; t < 1.3 && e.dist(h.pos) > 3; t += e.dt) {
    e.look(h.pos.x, h.pos.z);
    e.go(e.ang(h.pos), 1);
    yield;
  }
  e.halt();
  yield* aim(e, w, 0.12);
  if (r < 0.42) {
    const n = p > 1 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const T = 0.95 - i * 0.2;
      e.act('atk', T);
      yield* aim(e, w, T * 0.4);
      const x = e.pos.x + Math.sin(e.face) * 2.1,
        z = e.pos.z + Math.cos(e.face) * 2.1;
      w.cast({ k: 'circle', src: e.id, x, z, r: 2.5, d: T * 0.6, dmg: e.dmg, c: 'fire', kb: 13, pool: 'lava', pd: 4 });
      yield T * 0.6;
      if (p) w.cast({ k: 'ring', src: e.id, x, z, r: 9, sp: 7, dmg: e.dmg * 0.55, c: 'fire' });
      yield 0.7;
    }
  } else if (r < 0.66) {
    e.act('atk', 0.6);
    yield* aim(e, w, 0.6);
    const n = 7 + p * 2;
    for (let i = 0; i < n; i++) {
      const a = e.face + (i - (n - 1) / 2) * 0.2;
      w.cast({
        k: 'shot',
        src: e.id,
        x: e.pos.x + Math.sin(a),
        y: e.pos.y + 1,
        z: e.pos.z + Math.cos(a),
        vx: Math.sin(a) * (6 + (i % 2) * 1.6),
        vz: Math.cos(a) * (6 + (i % 2) * 1.6),
        r: 0.24,
        life: 2.6,
        dmg: e.dmg * 0.6,
        c: 'fire',
      });
    }
    w.sound('b_fire', 0.8);
    yield 1.1;
  } else if (r < 0.86) {
    e.act('atk', 0.7);
    yield 0.55;
    const n = 3 + p,
      a = e.ang(h.pos);
    for (let i = 0; i < n; i++) crawl(e, w, a + (i - (n - 1) / 2) * 0.55, 7, 0.95, 'fire', 2.4);
    w.sound('b_rumble', 0.8);
    yield 1.7;
  } else if (adds(w) < 3 + w.n * 2) {
    e.act('roar', 0.6);
    yield 0.6;
    summon(e, w, ['imp', 'bat'], 1 + w.n, 3);
    yield 0.8;
  }
}
function* quench(e: Enemy, w: Arena): Riddle {
  const layers = w.n > 2 || e.phase > 1 ? 2 : 1;
  let left = layers;
  w.say(
    layers > 1 ? 'His armor glows in two layers. Lure him into the water basins!' : 'His armor glows. Lure him into a water basin!',
    '#ff9a4a',
  );
  w.sound('b_roar', 1, 0.5);
  e.act('roar', 0.6);
  const a0 = rnd(6.28),
    n = layers + 2,
    fill = () =>
      Array.from({ length: n }, (_, i) => {
        const s = spot(w, a0 + (i / n) * 6.283, 6.4);
        return w.addProp('basin', s.x, s.z);
      });
  let bs = fill();
  yield 1.2;
  while (left > 0) {
    const h: HeroRef | null = e.target(w);
    if (!h) {
      yield 0.4;
      continue;
    }
    if (bs.every((b) => b.s)) {
      w.dropProps('basin');
      yield 0.6;
      bs = fill();
      yield 0.8;
    }
    const T = 1.15 - e.phase * 0.1;
    e.act('charge', T);
    yield* aim(e, w, T * 0.35);
    const a = e.face,
      dir = { x: Math.sin(a), z: Math.cos(a) },
      R = w.map.R - 1.2,
      q = e.pos.x * dir.x + e.pos.z * dir.z,
      L = clamp(-q + Math.sqrt(Math.max(0, q * q - (e.pos.x ** 2 + e.pos.z ** 2 - R * R))), 2, 26);
    w.cast({ k: 'strip', src: e.id, x: e.pos.x, z: e.pos.z, a, len: L, w: 1.05, d: T * 0.65 + 0.12, dmg: e.dmg * 1.3, c: 'fire', kb: 15 });
    w.sound('b_growl', 0.8, 0.45);
    yield T * 0.65;
    w.sound('b_dash', 1, 0.5);
    let run = 0,
      wet: PropRef | null = null;
    while (run < L && !wet) {
      const v = 17 * e.dt;
      run += v;
      e.pos.x += dir.x * v;
      e.pos.z += dir.z * v;
      e.at = Math.min(e.at, 0.5);
      for (const b of bs) if (!b.s && Math.hypot(b.pos.x - e.pos.x, b.pos.z - e.pos.z) < b.r + 0.75) wet = b;
      yield;
    }
    if (wet) {
      w.setProp(wet.id, 1);
      left--;
      w.sound('steam', 1);
      w.cast({ k: 'ring', src: e.id, x: e.pos.x, z: e.pos.z, r: 4, sp: 9, dmg: 0, c: 'soul' });
      if (left > 0) {
        w.say('One layer left!', '#ffb84a');
        e.act('stun');
        yield 1.4;
      }
    } else {
      e.act('stun');
      w.sound('b_boom', 0.8, 0.7);
      if (e.phase) summon(e, w, ['imp'], 1, 2);
      yield 1.1;
    }
  }
  return 6;
}

// ------------------------------------------------------------------ 5. The Thing That Sees
function* eye(e: Enemy, w: Arena): Brain {
  if (e.due) {
    yield* trial(
      e,
      w,
      30 + 2 * w.n,
      'Lead its gaze into every crystal',
      'Blinded by its own gaze!',
      'It has seen enough!',
      'void',
      gaze(e, w),
      () => ((e.x = [0, 0, 0]), w.dropProps('crystal')),
    );
    return;
  }
  const h = e.target(w);
  if (!h) {
    yield 0.4;
    return;
  }
  const p = e.phase,
    r = Math.random();
  yield* aim(e, w, 0.35);
  if (e.dist(h.pos) < 4.2 && r < 0.5) {
    e.act('atk', 0.8);
    w.cast({ k: 'circle', src: e.id, x: e.pos.x, z: e.pos.z, r: 4.6, d: 0.85, dmg: e.dmg, c: 'void', kb: 15 });
    w.sound('b_growl', 0.8, 0.4);
    yield 1.5;
  } else if (r < 0.32) {
    const n = 3 + (p > 0 ? 2 : 0),
      T = 1.05;
    e.act('cast', T);
    w.sound('b_charge', 0.7);
    yield* aim(e, w, T * 0.4);
    for (let i = 0; i < n; i++)
      w.cast({
        k: 'strip',
        src: e.id,
        x: e.pos.x,
        z: e.pos.z,
        a: e.face + (i - (n - 1) / 2) * 0.42,
        len: 22,
        w: 0.42,
        d: T * 0.6,
        dmg: e.dmg,
        c: 'void',
        laser: 0.5,
      });
    yield T * 0.6 + 1.0;
  } else if (r < 0.58) {
    e.act('cast', 0.5);
    yield 0.5;
    const n = 20 + p * 5,
      a0 = rnd(6.28),
      s = Math.random() < 0.5 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < (p > 1 ? 3 : 2); k++) {
        const a = a0 + s * i * 0.33 + (k * 6.283) / (p > 1 ? 3 : 2);
        w.cast({
          k: 'shot',
          src: e.id,
          x: e.pos.x + Math.sin(a),
          y: e.pos.y + 1,
          z: e.pos.z + Math.cos(a),
          vx: Math.sin(a) * 4.6,
          vz: Math.cos(a) * 4.6,
          r: 0.22,
          life: 4,
          dmg: e.dmg * 0.55,
          c: 'void',
        });
      }
      if (i % 3 === 0) w.sound('b_fire', 0.25, 1.6);
      yield 0.1;
    }
    yield 0.7;
  } else if (r < 0.8) {
    e.act('cast', 0.5);
    yield 0.4;
    yield* under(e, w, 5 + p, 0.36, 1.25, 'void', 0.75);
    yield 0.7;
  } else if (adds(w) < 2 + w.n * 2) {
    e.act('shut', 0.5);
    yield 0.7;
    summon(e, w, ['stalker', 'watcher', 'maw'], 1 + w.n, 4);
    yield 0.8;
  }
}
function* gaze(e: Enemy, w: Arena): Riddle {
  w.say('It sees you. Lead its gaze into the crystals!', '#ff7ad0');
  w.sound('b_roar', 1, 0.4);
  e.act('shut', 0.4);
  const n = 3 + (w.n - 1) + (e.phase > 1 ? 1 : 0),
    a0 = e.ang({ x: 0, z: 0 }),
    cs = Array.from({ length: n }, (_, i) => {
      const a = a0 + (i - (n - 1) / 2) * (2.1 / Math.max(1, n - 1)),
        d = 5.2 + (i % 2) * 1.9;
      return w.addProp('crystal', e.pos.x + Math.sin(a) * d, e.pos.z + Math.cos(a) * d);
    }),
    q = cs.map(() => 0),
    sent = cs.map(() => 0);
  yield 1.3;
  const h0 = e.target(w);
  e.x = [0.3, h0 ? e.ang(h0.pos) : a0, 20];
  w.cast({ k: 'gaze', src: e.id, x: 0, z: 0, w: 0.42, dmg: e.dmg * 0.38, c: 'void' });
  w.sound('b_charge', 1, 0.6);
  e.act('cast', 0.6);
  let t = 0,
    add = 7;
  while (q.some((v) => v < 1)) {
    t += e.dt;
    add -= e.dt;
    if (add < 0 && adds(w) < w.n + 1) {
      add = 9;
      summon(e, w, ['watcher', 'stalker'], 1, 5);
    }
    const h = e.target(w);
    if (h) {
      const s = (0.95 + e.phase * 0.14) * e.dt;
      e.x[1] += clamp(angDiff(e.ang(h.pos), e.x[1]), -s, s);
    }
    if (t > 0.9) e.x[0] = 1;
    e.face = e.x[1];
    e.at = 0.7;
    let L = 24;
    const sx = Math.sin(e.x[1]),
      cz = Math.cos(e.x[1]);
    let hit = -1;
    cs.forEach((c, i) => {
      if (q[i] >= 1) return;
      const dx = c.pos.x - e.pos.x,
        dz = c.pos.z - e.pos.z,
        f = dx * sx + dz * cz;
      if (f > 0 && f < L && Math.abs(dx * cz - dz * sx) < 0.72) {
        L = f - 0.3;
        hit = i;
      }
    });
    e.x[2] = L;
    if (hit >= 0 && t > 0.9) {
      q[hit] = Math.min(1, q[hit] + e.dt / 1.5);
      if (q[hit] >= 1) w.sound('chime', 1, 1.2);
      if (q[hit] - sent[hit] > 0.12 || q[hit] >= 1) {
        sent[hit] = q[hit];
        w.setProp(cs[hit].id, q[hit]);
      }
    }
    yield;
  }
  e.x = [0, 0, 0];
  e.act('shut', 0.5);
  yield 0.5;
  for (const c of cs) {
    const a = Math.atan2(e.pos.x - c.pos.x, e.pos.z - c.pos.z);
    w.cast({ k: 'strip', src: 0, x: c.pos.x, z: c.pos.z, a, len: e.dist(c.pos), w: 0.3, d: 0.02, dmg: 0, c: 'gold', laser: 0.6 });
  }
  yield 0.45;
  return 6;
}

Object.assign(ENEMIES, {
  king: D('The Slime King', 1050, 15, 1, 120, 30, 1.25, 2.4, '#a8e82e', 'goo', king, {
    boss: true,
    jelly: ['#a8e82e', '#287a1c', '#ffd23a'],
  }),
  mother: D('The Spore Mother', 1100, 15, 0, 180, 30, 1.35, 4, '#c77bff', 'spore', mother, { boss: true }),
  bell: D('The Bell Ringer', 1150, 16, 2.2, 240, 30, 0.9, 3.6, '#8fb8ff', 'mist', bell, { boss: true, fly: true }),
  smith: D('The Molten Smith', 1250, 18, 1.8, 320, 30, 1.1, 3.2, '#ff7a2a', 'magma', smith, { boss: true }),
  eye: D('The Thing That Sees', 980, 11, 0, 420, 34, 1.4, 4.2, '#d05aff', 'void', eye, { boss: true, fly: true }),
});
export { adds, crawl, spot, summon, trial, under, type Riddle };
