import type { Haz, HazCol } from '../combat/hazards';
import { clamp, pick, rnd } from '../engine/util';
import { adds, crawl, spot, summon, trial, under, type Riddle } from './bosses';
import { aim, chase, D, ENEMIES, lob, type Arena, type Brain, type Enemy, type HeroRef } from './enemy';

/**
 * The bosses of maps 6 to 10. Every heavy blow warns for at least 0.6 seconds.
 * At 75, 50 and 25 % health each one guards himself and sets a riddle against the clock, see trial().
 */

const cone = (e: Enemy, w: Arena, d: number, r: number, arc: number, c: HazCol, m = 1, a = e.face, o: Partial<Haz> = {}) =>
  w.cast({
    k: 'cone',
    src: e.id,
    x: e.pos.x,
    z: e.pos.z,
    a,
    arc,
    r,
    d,
    dmg: e.dmg * m,
    c,
    ...o,
  } as Haz);
const strip = (e: Enemy, w: Arena, a: number, d: number, len: number, wide: number, c: HazCol, m = 1, o: Partial<Haz> = {}) =>
  w.cast({
    k: 'strip',
    src: e.id,
    x: e.pos.x,
    z: e.pos.z,
    a,
    len,
    w: wide,
    d,
    dmg: e.dmg * m,
    c,
    ...o,
  } as Haz);
const blast = (e: Enemy, w: Arena, x: number, z: number, r: number, d: number, c: HazCol, m = 1, o: Partial<Haz> = {}) =>
  w.cast({
    k: 'circle',
    src: e.id,
    x,
    z,
    r,
    d,
    dmg: e.dmg * m,
    c,
    ...o,
  } as Haz);
const rings = (e: Enemy, w: Arena, n: number, c: HazCol, gap = 0.7, m = 0.6, r = 15) => {
  for (let i = 0; i < n; i++)
    w.cast({
      k: 'ring',
      src: e.id,
      x: e.pos.x,
      z: e.pos.z,
      r,
      sp: 6.8,
      d: i * gap,
      dmg: e.dmg * m,
      c,
    });
};
const shot = (e: Enemy, w: Arena, a: number, v: number, c: HazCol, m = 0.55, r = 0.24) =>
  w.cast({
    k: 'shot',
    src: e.id,
    x: e.pos.x + Math.sin(a) * e.r,
    y: e.pos.y + 1.2,
    z: e.pos.z + Math.cos(a) * e.r,
    vx: Math.sin(a) * v,
    vz: Math.cos(a) * v,
    r,
    life: 20 / v,
    dmg: e.dmg * m,
    c,
  });
const front = (e: Enemy, d: number): [number, number] => [e.pos.x + Math.sin(e.face) * d, e.pos.z + Math.cos(e.face) * d];
/** Walks until close enough, then turns to face. */
const near = function* (e: Enemy, w: Arena, reach: number, T: number): Brain {
  yield* chase(e, w, reach, T);
  yield* aim(e, w, 0.15);
};
const home = function* (e: Enemy, d = 0.5): Brain {
  for (let t = 0; t < 5 && Math.hypot(e.pos.x, e.pos.z) > d; t += e.dt) {
    e.look(0, 0);
    e.go(e.ang({ x: 0, z: 0 }), 2.6);
    yield;
  }
  e.halt();
};

// ------------------------------------------------------------------ 6. The Rime Giant and his winter
function* jotun(e: Enemy, w: Arena): Brain {
  if (e.due)
    return void (yield* trial(
      e,
      w,
      30 + e.phase * 2,
      'Light every brazier and keep them burning',
      'The ice melts off him!',
      'The last flame dies!',
      'ice',
      winter(e, w),
      () => w.dropProps('fyrfat'),
    ));
  const h = e.target(w);
  if (!h) return void (yield 0.4);
  const p = e.phase,
    r = Math.random();
  yield* near(e, w, 2.6, 1.5);
  if (r < 0.36) {
    // The axe comes down, and ice runs on from where it lands
    for (let i = 0; i < (p > 1 ? 2 : 1); i++) {
      const T = 1.0 - i * 0.2;
      e.act('slam', T);
      yield* aim(e, w, T * 0.35);
      const [x, z] = front(e, 2.6),
        a = e.face;
      blast(e, w, x, z, 2.7, T * 0.65, 'ice', 1.15, { kb: 13 });
      yield T * 0.65;
      for (let k = -1; k <= 1; k++) crawl(e, w, a + k * (0.42 - p * 0.04), 7 + p, 0.95, 'ice', 3.6);
      w.sound('b_rumble', 0.8, 0.7);
      yield 0.8;
    }
    yield 0.6;
  } else if (r < 0.58) {
    // Two wide sweeps, the second one back again
    for (let i = 0; i < 2 + (p > 0 ? 1 : 0); i++) {
      const T = i ? 0.62 : 0.85;
      e.act(i % 2 ? 'sweep' : 'atk', T);
      yield* aim(e, w, T * 0.3);
      cone(e, w, T * 0.7, 5, 1.35, 'ice', 0.95, e.face, { kb: 11 });
      yield T * 0.7;
      e.vel.set(Math.sin(e.face) * 6, 0, Math.cos(e.face) * 6);
      yield 0.22;
    }
    yield 0.9;
  } else if (r < 0.76) {
    // Breath of winter, sweeping from one side to the other
    e.act('cast', 0.8);
    w.sound('b_charge', 0.8, 0.7);
    yield* aim(e, w, 0.8);
    const s = Math.random() < 0.5 ? 1 : -1,
      a0 = e.face,
      n = 5 + p;
    for (let i = 0; i < n; i++) {
      const a = a0 + s * (i - (n - 1) / 2) * 0.42;
      cone(e, w, 0.62, 9.5, 0.24, 'ice', 0.8, a, { slow: 1.6 });
      yield 0.24;
    }
    yield 1.1;
  } else if (r < 0.9 || adds(w) > 3 + w.n) {
    e.act('roar', 0.7);
    w.sound('b_roar', 0.8, 0.55);
    yield 0.7;
    yield* under(e, w, 5 + p * 2, 0.36, 1.35, 'ice', 0.85);
    rings(e, w, 1 + p, 'ice');
    yield 1.2;
  } else {
    e.act('roar', 0.6);
    yield 0.6;
    summon(e, w, ['rimling', 'rimling', 'isvette'], 2 + w.n, 3.6);
    yield 0.8;
  }
}
/** Light every brazier and keep them burning. Only firelight shelters from the blizzard. */
function* winter(e: Enemy, w: Arena): Riddle {
  w.say('The great winter comes! Strike the braziers to light them, and shelter by the fire when the storm hits.', '#a8e0ff');
  w.sound('b_roar', 1, 0.5);
  yield* home(e);
  const n = 3 + (w.n > 2 ? 1 : 0),
    a0 = rnd(6.28),
    fs = Array.from({ length: n }, (_, i) => {
      const s = spot(w, a0 + (i / n) * 6.283, 7);
      return w.addProp('fyrfat', s.x, s.z);
    }),
    seen = fs.map(() => 0);
  let storm = 4.2,
    snow = 3.4 - e.phase * 0.4;
  yield 1;
  for (;;) {
    fs.forEach((f, i) => {
      if (f.hits <= seen[i]) return;
      seen[i] = f.hits;
      if (!f.s) {
        w.setProp(f.id, 1);
        w.sound('b_fire', 1, 0.8);
      }
    });
    if (fs.every((f) => f.s)) break;
    storm -= e.dt;
    snow -= e.dt;
    const lit = fs.filter((f) => f.s);
    if (storm <= 0 && lit.length) {
      const d = 2.4 - e.phase * 0.2;
      e.act('toll', d);
      w.sound('b_charge', 0.9, 0.5);
      w.cast({
        k: 'gale',
        src: e.id,
        x: 0,
        z: 0,
        r: w.map.R + 1,
        d,
        dmg: e.dmg * 2,
        c: 'ice',
        kb: 8,
        safe: lit.map((f) => [f.pos.x, f.pos.z, 2.7] as [number, number, number]),
      });
      storm = d + 6.5;
      snow = Math.max(snow, d + 0.6);
    }
    if (snow <= 0) {
      // Snowballs at the flames, or at you when nothing burns
      snow = 3.5 - e.phase * 0.45;
      const f = lit.length > 1 ? pick(lit) : null,
        h = pick(w.heroes);
      e.act('atk', 0.5);
      if (f) {
        const T = 1.3;
        lob(e, w, f.pos.x, f.pos.z, T, 1.9, { c: 'ice' }, 0.8);
        const t0 = seen[fs.indexOf(f)];
        for (let t = 0; t < T; t += e.dt) yield;
        // A fresh blow on the brazier while the snow is in the air saves the flame
        if (f.hits === t0) w.setProp(f.id, 0);
      } else if (h) lob(e, w, h.pos.x + h.vel.x * 0.5, h.pos.z + h.vel.z * 0.5, 1.1, 1.5, { c: 'ice' }, 0.8);
    }
    yield;
  }
  w.cancel(e.id);
  w.sound('steam', 1);
  yield 0.6;
  return 6;
}

// ------------------------------------------------------------------ 7. The Kraken never leaves its pool
function* kraken(e: Enemy, w: Arena): Brain {
  e.halt();
  if (e.due)
    return void (yield* trial(
      e,
      w,
      26,
      'Cut down every arm before the flood',
      'It sinks back, bleeding!',
      'The flood takes you!',
      'sea',
      flood(e, w),
      () => w.enemies.forEach((o) => o.kind === 'arm' && (o.hp = 0)),
    ));
  const h = e.target(w);
  if (!h) return void (yield 0.4);
  const p = e.phase,
    r = Math.random();
  yield* aim(e, w, 0.4);
  if (r < 0.34) {
    // Arms slam down, one after the other, wherever you run
    const n = 3 + p;
    for (let i = 0; i < n; i++) {
      const t = pick(w.heroes) ?? h,
        a = e.ang({ x: t.pos.x + t.vel.x * 0.35, z: t.pos.z + t.vel.z * 0.35 }),
        T = 0.85;
      e.act(i % 2 ? 'sweep' : 'slam', T);
      strip(e, w, a, T, 17, 1.05, 'sea', 1, { kb: 11 });
      if (p > 1) for (const o of [-0.6, 0.6]) strip(e, w, a + o, T + 0.15, 17, 0.8, 'sea', 0.8);
      yield 0.5;
    }
    yield 1.1;
  } else if (r < 0.54) {
    // Everything within reach at once: get out, then back in
    e.act('spin', 1.05);
    w.sound('b_growl', 0.9, 0.5);
    blast(e, w, e.pos.x, e.pos.z, 6.2, 1.05, 'sea', 1.2, { kb: 15 });
    yield 1.25;
    rings(e, w, 2 + p, 'sea', 0.75);
    yield 1.5;
  } else if (r < 0.74) {
    e.act('cast', 0.7);
    yield 0.7;
    const n = 6 + p * 2 + w.n;
    for (let i = 0; i < n; i++) {
      const t = pick(w.heroes) ?? h,
        k = i % 2;
      lob(
        e,
        w,
        t.pos.x + rnd(-4, 4) * k + t.vel.x * 0.6,
        t.pos.z + rnd(-4, 4) * k + t.vel.z * 0.6,
        rnd(1, 1.3),
        1.4,
        i % 3 ? { c: 'sea' } : { c: 'poison', pool: 'poison', pd: 5 },
        0.75,
      );
      w.sound('b_spit', 0.6, 0.5);
      yield 0.13;
    }
    yield 1;
  } else if (r < 0.9 || adds(w) > 2 + w.n) {
    // A tidal wave with one gap. The gap is where no line is drawn.
    e.act('roar', 1.1);
    w.sound('b_charge', 1, 0.5);
    const gap = e.ang(h.pos) + rnd(1, 2) * (Math.random() < 0.5 ? 1 : -1),
      half = 0.52 - p * 0.05;
    cone(e, w, 1.35, w.map.R + 1, Math.PI - half, 'sea', 1.3, gap + Math.PI, {
      kb: 14,
    });
    yield 2.1;
  } else {
    e.act('cast', 0.6);
    yield 0.6;
    summon(e, w, ['krabbe', 'manet', 'dypling'], 1 + w.n, 6);
    yield 0.8;
  }
}
/** Its arms rise around you. Cut them all down before the flood. */
function* flood(e: Enemy, w: Arena): Riddle {
  w.say('Its arms rise around you! Cut them all down before the flood.', '#5ae8d0');
  w.sound('b_roar', 1, 0.4);
  e.act('roar', 0.6);
  yield 0.8;
  const n = 3 + w.n + (e.phase > 1 ? 1 : 0),
    a0 = rnd(6.28),
    ids = Array.from({ length: n }, (_, i) => {
      const s = spot(w, a0 + (i / n) * 6.283, 6.5 + (i % 2) * 2.6);
      return w.spawn('arm', s.x, s.z, { drop: false }).id;
    });
  let spit = 2.5;
  while (w.enemies.some((o) => ids.includes(o.id) && !o.dead)) {
    if ((spit -= e.dt) <= 0) {
      spit = 3 - e.phase * 0.4;
      const h = pick(w.heroes);
      if (h) lob(e, w, h.pos.x + h.vel.x * 0.5, h.pos.z + h.vel.z * 0.5, 1.1, 1.5, { c: 'sea' }, 0.75);
    }
    yield;
  }
  return 6;
}

// ------------------------------------------------------------------ 8. The Sand Worm follows footsteps
/** Tunnels after a hero, then bursts out under them. Returns where it came up. */
const burst = function* (e: Enemy, w: Arena, hunt: number, warn: number, r: number): Brain {
  const h = e.target(w);
  if (!h) return void (yield 0.4);
  for (let t = 0; t < hunt; t += e.dt) {
    const d = e.dist(h.pos);
    e.look(h.pos.x, h.pos.z, 6);
    if (d > 0.4) e.go(e.ang(h.pos), clamp(d / 2, 0.8, 2.6));
    else e.halt();
    yield;
  }
  e.halt();
  blast(e, w, e.pos.x, e.pos.z, r, warn, 'sand', 1.15, { kb: 14 });
  w.sound('b_rumble', 0.9, 0.7);
  yield warn;
  e.hidden = false;
  e.ghost = 0;
  e.act('up', 0.01);
  w.sound('b_roar', 0.6, 0.9);
};
const dig = function* (e: Enemy, w: Arena): Brain {
  e.act('down', 0.01);
  w.sound('b_rumble', 0.7);
  yield 0.6;
  e.hidden = true;
  e.ghost = 1;
};
function* orm(e: Enemy, w: Arena): Brain {
  if (e.due)
    return void (yield* trial(
      e,
      w,
      e.phase > 0 ? 36 : 28,
      'Lure the wyrm up under the powder kegs',
      'The powder tears its armor open!',
      'The wyrm brings the roof down!',
      'sand',
      powder(e, w),
      () => w.dropProps('krutt'),
    ));
  const h = e.target(w);
  if (!h) return void (yield 0.4);
  const p = e.phase,
    r = Math.random();
  yield* aim(e, w, 0.3);
  if (e.dist(h.pos) < 5 && r < 0.4) {
    for (let i = 0; i < 2; i++) {
      const T = i ? 0.62 : 0.8;
      e.act('atk', T);
      yield* aim(e, w, T * 0.35);
      const [x, z] = front(e, 3);
      blast(e, w, x, z, 2.2, T * 0.65, 'sand', 1.05, { kb: 10 });
      yield T * 0.65 + 0.25;
    }
    yield 0.6;
  } else if (r < 0.34) {
    // Sand and stone in a fan, then the gaps
    e.act('cast', 0.75);
    yield* aim(e, w, 0.75);
    const n = 9 + p * 2;
    for (let k = 0; k < 2 + (p > 1 ? 1 : 0); k++) {
      for (let i = 0; i < n; i++) shot(e, w, e.face + (i - (n - 1) / 2 + (k % 2) * 0.5) * 0.17, 7.5, 'sand');
      w.sound('b_spit', 0.9, 0.4);
      yield 0.5;
    }
    yield 0.6;
  } else if (r < 0.5) {
    e.act('slam', 0.9);
    yield 0.9;
    const a = rnd(6.28),
      n = 5 + p;
    for (let i = 0; i < n; i++) crawl(e, w, a + (i / n) * 6.283, 8, 1, 'sand', 2.6);
    rings(e, w, 1 + p, 'sand');
    w.sound('b_boom', 0.8, 0.5);
    yield 1.6;
  } else if (r < 0.88 || adds(w) > 3 + w.n) {
    yield* dig(e, w);
    for (let i = 0; i < 2 + p; i++) {
      yield* burst(e, w, i ? 0.7 : 1.3, 0.75, 2.5);
      if (i < 1 + p) {
        yield 0.35;
        yield* dig(e, w);
      }
    }
    yield 1.3;
  } else {
    e.act('roar', 0.6);
    yield 0.6;
    summon(e, w, ['skarabe', 'skarabe', 'kobra'], 2 + w.n, 3.6);
    yield 0.8;
  }
}
/** Lure it up beneath the powder kegs. */
function* powder(e: Enemy, w: Arena): Riddle {
  const need = e.phase > 0 ? 2 : 1;
  w.say(
    need > 1
      ? 'The wyrm follows your steps. Lure it up under two powder kegs!'
      : 'The wyrm follows your steps. Lure it up under a powder keg!',
    '#ffd06a',
  );
  let left = need;
  const fill = () => {
    const a0 = rnd(6.28),
      n = 3 + (w.n > 2 ? 1 : 0);
    return Array.from({ length: n }, (_, i) => {
      const s = spot(w, a0 + (i / n) * 6.283, 6.8);
      return w.addProp('krutt', s.x, s.z);
    });
  };
  yield* dig(e, w);
  let ks = fill();
  yield 0.8;
  while (left > 0) {
    if (ks.every((k) => k.s)) {
      w.dropProps('krutt');
      yield 0.5;
      ks = fill();
      yield 0.6;
    }
    yield* burst(e, w, 1.5 - e.phase * 0.12, 0.95 - e.phase * 0.08, 2.4);
    const hit = ks.filter((k) => !k.s && e.dist(k.pos) < 2.9);
    if (hit.length) {
      for (const k of hit) {
        w.setProp(k.id, 1);
        blast(e, w, k.pos.x, k.pos.z, 3.2, 0.02, 'fire', 0.5);
      }
      left--;
      e.act('stun');
      if (left > 0) {
        w.say('One more!', '#ffb84a');
        yield 1.1;
        yield* dig(e, w);
      }
    } else {
      // It lies in the open for a moment, so there is something to hit
      yield 1.3;
      yield* dig(e, w);
    }
  }
  return 6;
}

// ------------------------------------------------------------------ 9. The Storm Dragon and the lightning rods
const swoop = function* (e: Enemy, w: Arena, n: number): Brain {
  e.act('fly', 0.6);
  w.sound('b_roar', 0.6, 1.1);
  yield 0.6;
  e.hidden = true;
  e.ghost = 1;
  yield 0.4;
  for (let i = 0; i < n; i++) {
    const h = pick(w.heroes);
    if (!h) break;
    const a = rnd(6.28),
      R = w.map.R - 2,
      T = 0.95;
    e.face = a;
    // The line crosses the hero, from one edge to the other
    const q = h.pos.x * Math.sin(a) + h.pos.z * Math.cos(a),
      sx = h.pos.x - Math.sin(a) * q,
      sz = h.pos.z - Math.cos(a) * q,
      half = Math.sqrt(Math.max(9, R * R - (sx * sx + sz * sz)));
    e.pos.x = sx - Math.sin(a) * half;
    e.pos.z = sz - Math.cos(a) * half;
    strip(e, w, a, T, half * 2, 1.7, 'storm', 1.15, { kb: 14 });
    w.sound('b_charge', 0.6, 0.8);
    yield T - 0.12;
    e.hidden = false;
    e.ghost = 0;
    e.act('dive', 0.05);
    w.sound('b_dash', 1, 0.6);
    for (let s = 0; s < half * 2; s += 30 * e.dt) {
      e.pos.x += Math.sin(a) * 30 * e.dt;
      e.pos.z += Math.cos(a) * 30 * e.dt;
      yield;
    }
    if (i < n - 1) {
      e.hidden = true;
      e.ghost = 1;
      yield 0.3;
    }
  }
  e.hidden = false;
  e.ghost = 0;
  e.act('roar', 0.3);
};
function* drage(e: Enemy, w: Arena): Brain {
  if (e.due)
    return void (yield* trial(
      e,
      w,
      (w.n > 1 ? 24 : 32) + e.phase * 2,
      'Stand by each lightning rod until it is charged',
      'Struck down by its own lightning!',
      'The sky opens!',
      'storm',
      rods(e, w),
      () => w.dropProps('lynstang'),
    ));
  const h = e.target(w);
  if (!h) return void (yield 0.4);
  const p = e.phase,
    r = Math.random();
  if (r < 0.32) {
    yield* near(e, w, 2.8, 1.6);
    for (let i = 0; i < 2 + (p > 0 ? 1 : 0); i++) {
      const T = i ? 0.6 : 0.78;
      e.act(i % 2 ? 'sweep' : 'atk', T);
      yield* aim(e, w, T * 0.35);
      cone(e, w, T * 0.65, 5, 1.0, 'storm', 0.95, e.face, { kb: 8 });
      yield T * 0.65;
      e.vel.set(Math.sin(e.face) * 7, 0, Math.cos(e.face) * 7);
      yield 0.2;
    }
    // The tail follows
    e.act('spin', 0.7);
    blast(e, w, e.pos.x, e.pos.z, 4.4, 0.7, 'storm', 0.9, { kb: 14 });
    yield 1.6;
  } else if (r < 0.56) {
    // Breath of lightning, drawn across the floor
    yield* aim(e, w, 0.3);
    const s = Math.random() < 0.5 ? 1 : -1,
      n = 8 + p * 2,
      a0 = e.ang(h.pos) - s * 0.75;
    e.act('cast', 0.85);
    w.sound('b_charge', 1, 0.8);
    yield 0.25;
    for (let i = 0; i < n; i++) {
      const a = a0 + s * i * (1.7 / (n - 1));
      strip(e, w, a, 0.7, 18, 0.62, 'storm', 0.85, { laser: 0.16 });
      yield 0.13;
    }
    yield 1.5;
  } else if (r < 0.78) {
    yield* swoop(e, w, 2 + p);
    yield 1.1;
  } else if (r < 0.92 || adds(w) > 2 + w.n) {
    // Wings beat: it pushes, and lightning lands where you are blown
    e.act('roar', 0.8);
    cone(e, w, 0.85, 9, 1.0, 'storm', 0.5, e.ang(h.pos), { kb: 20 });
    yield 0.95;
    yield* under(e, w, 5 + p * 2, 0.3, 1.45, 'storm', 0.75);
    yield 1;
  } else {
    e.act('roar', 0.6);
    yield 0.6;
    summon(e, w, ['harpe', 'gnist'], 1 + w.n, 4);
    yield 0.8;
  }
}
/** Stand by each rod until it is charged, while lightning hunts you. */
function* rods(e: Enemy, w: Arena): Riddle {
  w.say('The dragon calls the lightning. Stand by each rod until it is charged!', '#c8b8ff');
  w.sound('b_roar', 1, 0.7);
  yield* home(e);
  e.act('fly', 0.5);
  const n = 3 + (w.n > 2 ? 1 : 0),
    a0 = rnd(6.28),
    rs = Array.from({ length: n }, (_, i) => {
      const s = spot(w, a0 + (i / n) * 6.283, 7.4);
      return w.addProp('lynstang', s.x, s.z);
    }),
    q = rs.map(() => 0),
    sent = rs.map(() => 0);
  let bolt = 2.4,
    ring = 6;
  yield 1;
  while (q.some((v) => v < 1)) {
    bolt -= e.dt;
    ring -= e.dt;
    if (e.at > 1.4) e.act('fly', 0.5);
    rs.forEach((o, i) => {
      if (q[i] >= 1) return;
      const by = w.heroes.filter((h) => Math.hypot(h.pos.x - o.pos.x, h.pos.z - o.pos.z) < 2.6).length;
      q[i] = clamp(q[i] + (by ? (e.dt / (3 + e.phase * 0.4)) * (1 + 0.4 * (by - 1)) : -e.dt * 0.06), 0, 1);
      if (Math.abs(q[i] - sent[i]) > 0.1 || (q[i] >= 1 && sent[i] < 1)) {
        sent[i] = q[i];
        w.setProp(o.id, q[i]);
        if (q[i] >= 1) w.sound('chime', 1, 1.1);
      }
    });
    if (bolt <= 0) {
      bolt = 1.55 - e.phase * 0.16;
      for (const h of w.heroes) blast(e, w, h.pos.x, h.pos.z, 1.5, 0.95, 'storm', 1);
    }
    if (ring <= 0) {
      ring = 6.5 - e.phase;
      e.act('roar', 0.6);
      rings(e, w, 1, 'storm', 0.6, 0.6, 18);
    }
    yield;
  }
  yield 0.3;
  for (const o of rs) {
    const a = Math.atan2(e.pos.x - o.pos.x, e.pos.z - o.pos.z);
    w.cast({
      k: 'strip',
      src: 0,
      x: o.pos.x,
      z: o.pos.z,
      a,
      len: e.dist(o.pos),
      w: 0.3,
      d: 0.02,
      dmg: 0,
      c: 'storm',
      laser: 0.7,
    });
  }
  yield 0.5;
  return 6;
}

// ------------------------------------------------------------------ 10. The Hollow King, keeper of the last light
const slip = function* (e: Enemy, w: Arena, h: HeroRef, d: number): Brain {
  e.ghost = 1;
  w.sound('b_vanish', 0.7, 0.8);
  yield 0.28;
  const a = Math.atan2(h.vel.x, h.vel.z) + rnd(-0.6, 0.6);
  e.pos.x = h.pos.x + Math.sin(a) * d;
  e.pos.z = h.pos.z + Math.cos(a) * d;
  e.face = e.ang(h.pos);
  e.ghost = 0;
  yield 0.1;
};
function* hulkonge(e: Enemy, w: Arena): Brain {
  if (e.due)
    return void (yield* trial(
      e,
      w,
      16 + e.phase * 9,
      'Strike the king with the burning crown',
      'The crown cracks!',
      'All his echoes strike at once!',
      'gold',
      mirrors(e, w),
      () => w.enemies.forEach((o) => (o.kind === 'ekko' || o.kind === 'ekte') && (o.hp = 0)),
    ));
  const h = e.target(w);
  if (!h) return void (yield 0.4);
  const p = e.phase,
    r = Math.random();
  if (r < 0.36) {
    if (e.dist(h.pos) > 5) yield* slip(e, w, h, 3);
    else yield* near(e, w, 1.9, 1.2);
    const L: [string, number, number, number][] = [
      ['atk', 0.7, 3.6, 1.15],
      ['sweep', 0.6, 3.6, 1.15],
      ['thrust', 0.65, 0, 0],
      ['slam', 0.85, 0, 1],
    ];
    for (const [an, T, reach, arc] of L.slice(0, 3 + (p > 0 ? 1 : 0))) {
      e.act(an, T);
      yield* aim(e, w, T * 0.4);
      if (reach) cone(e, w, T * 0.6, reach, arc, 'gold', 0.9);
      else if (!arc) strip(e, w, e.face, T * 0.6, 7, 0.75, 'gold', 1);
      else {
        const [x, z] = front(e, 1.8);
        blast(e, w, x, z, 2.8, T * 0.6, 'gold', 1.3, { kb: 14 });
      }
      yield T * 0.6;
      e.vel.set(Math.sin(e.face) * (reach ? 6 : arc ? 3 : 26), 0, Math.cos(e.face) * (reach ? 6 : arc ? 3 : 26));
      yield 0.16;
    }
    yield 1.1 - p * 0.12;
  } else if (r < 0.54) {
    // Royal decree: half the hall burns, then the other half
    e.act('cast', 1.1);
    w.sound('b_bell', 0.8, 0.7);
    yield* aim(e, w, 0.2);
    const a = e.face;
    cone(e, w, 1.15, w.map.R + 4, 1.5708, 'gold', 1.3, a);
    yield 0.95;
    cone(e, w, 1.05, w.map.R + 4, 1.5708, 'gold', 1.3, a + Math.PI);
    if (p > 1) {
      yield 0.95;
      cone(e, w, 1.05, w.map.R + 4, 1.5708, 'gold', 1.3, a + 1.5708);
    }
    yield 1.9;
  } else if (r < 0.72) {
    // Swords rain in a grid, first on the squares, then between them
    e.act('roar', 0.7);
    yield 0.6;
    const [cx, cz] = [h.pos.x, h.pos.z],
      N = 2;
    for (let k = 0; k < 2 + (p > 1 ? 1 : 0); k++) {
      for (let i = -N; i <= N; i++)
        for (let j = -N; j <= N; j++)
          if (((i + j + k) & 1) === 0)
            blast(e, w, cx + i * 2.1, cz + j * 2.1, 1.15, 0.9, 'gold', 0.85, {
              hush: true,
            });
      w.sound('b_charge', 0.4, 1.4);
      yield 0.8;
    }
    w.sound('b_boom', 0.6);
    yield 0.9;
  } else if (r < 0.9 || adds(w) > 2 + w.n) {
    // Rings of light with a turning gap
    e.act('spin', 0.7);
    yield 0.7;
    const n = 26,
      s = Math.random() < 0.5 ? 1 : -1,
      g0 = e.ang(h.pos);
    for (let k = 0; k < 4 + p; k++) {
      for (let i = 4; i < n; i++) shot(e, w, g0 + s * k * 0.42 + ((i - 1.5) / n) * 6.283, 5.2, 'void', 0.6, 0.26);
      w.sound('b_fire', 0.6, 0.6);
      yield 0.72;
    }
    yield 1;
  } else {
    e.act('roar', 0.6);
    yield 0.6;
    summon(e, w, ['skyggeridder', 'hoffmagiker', 'gargoyle'], 1 + w.n, 4);
    yield 0.8;
  }
}
/** He steps into his reflections. Only the true one wears a burning crown. */
function* mirrors(e: Enemy, w: Arena): Riddle {
  const need = 1 + e.phase;
  w.say('The King hides among his echoes. Strike the one with the burning crown!', '#ffd86a');
  w.sound('b_roar', 0.9, 0.6);
  yield* home(e);
  e.act('spin', 0.5);
  yield 0.5;
  e.ghost = 1;
  e.hidden = true;
  for (let done = 0; done < need;) {
    const n = 5 + e.phase + (w.n > 2 ? 1 : 0),
      a0 = rnd(6.28),
      real = Math.floor(rnd(n)),
      es = Array.from({ length: n }, (_, i) => {
        const s = spot(w, a0 + (i / n) * 6.283, 5.8);
        return w.spawn(i === real ? 'ekte' : 'ekko', s.x, s.z, {
          drop: false,
          fx: 0,
          fz: 0,
        });
      });
    const burst = new Set<number>();
    let t = 9 - e.phase * 0.8,
      beat = 1.4;
    while (t > 0 && !es[real].dead && es[real].hp > 0) {
      t -= e.dt;
      beat -= e.dt;
      es.forEach((o, i) => {
        // A false king bursts when he falls
        if (i === real || burst.has(i) || (!o.dead && o.hp > 0)) return;
        burst.add(i);
        w.cancel(o.id);
        blast(e, w, o.pos.x, o.pos.z, 2.6, 0.65, 'void', 0.9);
      });
      if (beat <= 0) {
        // All of them strike at once
        beat = 2.1;
        for (const o of es)
          if (!o.dead) {
            const h = o.target(w);
            if (h) o.face = o.ang(h.pos);
            o.act('atk', 0.8);
            w.cast({
              k: 'strip',
              src: o.id,
              x: o.pos.x,
              z: o.pos.z,
              a: o.face,
              len: 9,
              w: 0.55,
              d: 0.8,
              dmg: e.dmg * 0.75,
              c: 'gold',
            });
          }
      }
      yield;
    }
    const won = es[real].dead || es[real].hp <= 0;
    for (const o of es)
      if (!o.dead) {
        w.cancel(o.id);
        o.hp = 0;
      }
    if (won) {
      done++;
      w.sound('chime', 1, 0.9 + done * 0.2);
      if (done < need) w.say('He slipped away. Find him again!', '#ffb84a');
      yield 0.7;
    } else {
      w.say('Too late. The echoes strike as one.', '#ff8a7a');
      yield 0.2;
      for (let i = 0; i < 3; i++) {
        for (const h of w.heroes) blast(e, w, h.pos.x, h.pos.z, 2, 0.85, 'gold', 1.1);
        yield 0.6;
      }
      yield 0.8;
    }
  }
  return 6.5;
}

/** An arm of the kraken: rooted where it rose, slamming at whoever is closest. */
function* arm(e: Enemy, w: Arena): Brain {
  yield rnd(0.6, 1.6);
  for (;;) {
    const h = e.target(w);
    if (!h || e.dist(h.pos) > 9) {
      yield 0.4;
      continue;
    }
    const T = 0.85;
    e.act('atk', T);
    yield* aim(e, w, T * 0.35);
    w.cast({
      k: 'strip',
      src: e.id,
      x: e.pos.x,
      z: e.pos.z,
      a: e.face,
      len: 5.6,
      w: 0.75,
      d: T * 0.65,
      dmg: e.dmg,
      c: 'sea',
      kb: 9,
    });
    yield T * 0.65 + rnd(1.1, 2);
  }
}
/** Echoes only move when the king tells them to. A false one bursts when it falls. */
function* echo(e: Enemy, w: Arena): Brain {
  const h = e.target(w);
  if (h) e.look(h.pos.x, h.pos.z);
  yield;
}

Object.assign(ENEMIES, {
  jotun: D('The Rime Giant', 1450, 19, 1.3, 520, 36, 1.35, 4.2, '#9adcff', 'mist', jotun, { boss: true }),
  kraken: D('The Kraken', 1500, 19, 0, 620, 36, 1.9, 4.0, '#3ac8a8', 'goo', kraken, { boss: true }),
  orm: D('The Sand Wyrm', 1500, 20, 2.8, 720, 38, 1.3, 3.8, '#e0a84a', 'bone', orm, { boss: true }),
  drage: D('The Storm Dragon', 1600, 21, 2.4, 840, 40, 1.5, 3.8, '#b0a0ff', 'mist', drage, { boss: true, fly: true }),
  hulkonge: D('The Hollow King', 1850, 22, 2.7, 1000, 50, 0.95, 3.1, '#ffd06a', 'void', hulkonge, { boss: true }),
  arm: D('Kraken Arm', 120, 17, 0, 4, 0.2, 0.6, 3.0, '#3ac8a8', 'goo', arm),
  ekko: D('Echo', 60, 16, 0, 0, 0, 0.7, 2.4, '#6a5a8a', 'void', echo),
  ekte: D('Echo', 60, 16, 0, 0, 0, 0.7, 2.4, '#ffd06a', 'void', echo),
});
