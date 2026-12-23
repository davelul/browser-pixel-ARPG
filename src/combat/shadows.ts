import * as THREE from 'three';
import { angDiff, clamp, damp, rnd } from '../engine/util';
import type { Enemy } from '../entities/enemy';
import { pool, rift, shade, type Shade, spill, VIOLET } from '../fx/umbra';
import type { ActEv, UmbraEv } from '../game/events';
import type { Game } from '../game/game';
import type { Hero } from '../game/hero';
import { heightAt } from '../world/terrain';
import { weapon } from './weapons';

/**
 * The rogue's shadow clones. A clone is a copy of the hero's pose that stands by its own enemy and strikes whenever the
 * hero strikes. The hero's owner decides when one appears and deals its damage; everybody else sees the same through the
 * `umbra` event.
 */
export interface Clone {
  o: Shade;
  pos: THREE.Vector3;
  face: number;
  t: number;
  /** How long it stays, and whether it bursts when it goes. */
  T: number;
  burst: boolean;
  /** On the way somewhere in one leap. */
  leap: { from: THREE.Vector3; to: THREE.Vector3; t: number } | null;
}
/** What a clone deals of the hero's damage, and what each rank of Sharper Shadows adds. The talent texts say the same. */
const SHARE = 0.16,
  SHARPER = 0.06;
/** What a clone repeats: when the blow lands, its strength, and whether it hits all around. */
const ECHO: Record<string, [number, number, boolean?]> = {
  cutR: [0.12, 0.82],
  cutL: [0.12, 0.82],
  stabR: [0.11, 1.05],
  stabL: [0.11, 1.05],
  crosscut: [0.18, 1.6],
  twirl: [0.2, 1.4, true],
  lungecut: [0.1, 1.7],
  gut: [0.14, 2.35, true],
  pirouette: [0.12, 1.65, true],
  plunge: [0.36, 1.95, true],
};
const LEAP = 0.11;
const near = (g: Game, p: THREE.Vector3, r: number) =>
  g.enemies.filter((e) => !e.away && !e.dead && e.dist(p) < r + e.r).sort((a, b) => a.dist(p) - b.dist(p));
const onGround = (p: THREE.Vector3) => p.setY(heightAt(p.x, p.z));
/** A spot next to an enemy. Each clone has its own side. */
const beside = (e: Enemy, i: number, h: Hero) => {
  const a = Math.atan2(h.pos.x - e.pos.x, h.pos.z - e.pos.z) + [1.5, -1.5, 2.7, -2.7][i % 4],
    d = e.r + 0.85;
  return onGround(new THREE.Vector3(e.pos.x + Math.sin(a) * d, 0, e.pos.z + Math.cos(a) * d));
};

const send = (g: Game, h: Hero, k: UmbraEv['k'], p: { x: number; z: number }, n: number, o: Partial<UmbraEv> = {}) =>
  g.emit({ t: 'umbra', p: h.id, k, x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, n, ...o });
/** Call a clone for T seconds. Only the owner. A full house sends the oldest one here instead. */
export const callClone = (g: Game, h: Hero, T: number, p: { x: number; z: number } = h.pos, cap = h.sheet.t('legion') ? 3 : 1) =>
  send(g, h, 'clone', p, T, { c: cap, b: h.sheet.t('burst') });

/** Everybody hears this. */
export function umbra(g: Game, h: Hero, e: UmbraEv) {
  const p = onGround(new THREE.Vector3(e.x, 0, e.z));
  if (e.k === 'clone') {
    if (h.clones.length >= Math.max(e.c ?? 1, h.buff.eclipse > 0 ? 4 : 1)) {
      const c = h.clones.reduce((a, b) => (b.T - b.t < a.T - a.t ? b : a));
      rift(g, c.pos, p);
      c.T = Math.max(c.T - c.t, e.n);
      c.t = 0.2;
      c.pos.copy(p);
      c.leap = null;
    } else {
      const o = shade(g, h, new THREE.Color(VIOLET));
      o.k(0);
      h.clones.push({ o, pos: p, face: h.face, t: 0, T: e.n, burst: !!e.b, leap: null });
    }
    spill(g, p, 0.9);
    g.snd.play('vanish', h.mine ? 0.45 : 0.2, 1.5);
  } else if (e.k === 'wake') {
    // What a dash leaves behind, and what becomes of it
    const o = shade(g, h, new THREE.Color(VIOLET)),
      q = p.clone();
    o.pose(q.x - h.pos.x, q.z - h.pos.z);
    let t = 0;
    g.jobs.push((dt) => {
      t += dt;
      o.k(0.5 + t);
      if (t < 0.5) return true;
      o.gone();
      if (g.mode === 'run') burst(g, h, q, e.n);
      return false;
    });
  } else if (e.k === 'swap') {
    const c = h.clones.reduce<Clone | null>((a, b) => (!a || b.pos.distanceTo(p) < a.pos.distanceTo(p) ? b : a), null),
      from = h.pos.clone();
    rift(g, from, p);
    rift(g, p, from);
    spill(g, from, 1.2);
    g.snd.play('blink', h.mine ? 0.8 : 0.4, 1.2);
    if (c) {
      c.pos.copy(from);
      c.t = Math.max(c.t, c.T - 0.12);
      c.leap = null;
    }
    if (h.mine) h.place(p.x, p.z, h.face);
  } else pool(g, p, 3.4, e.n, h.pos);
}
/** Shadow that bursts and hurts whoever stands close. */
function burst(g: Game, h: Hero, p: THREE.Vector3, mul: number) {
  spill(g, p, 1.7);
  pool(g, p, 2.3, 0.7);
  g.snd.play('arcane', h.mine ? 0.5 : 0.25, 0.8);
  g.combat.blast(h, p.x, p.z, 2.3, { mul, el: 'arcane', kb: 4, po: 1, power: true, quiet: true });
}
/** Send a clone away. */
function banish(g: Game, h: Hero, c: Clone, quiet = false) {
  c.o.gone();
  h.clones.splice(h.clones.indexOf(c), 1);
  if (quiet) return;
  if (c.burst) burst(g, h, c.pos, 0.9);
  else spill(g, c.pos, 0.7);
}
export const banishAll = (g: Game, h: Hero) => [...h.clones].forEach((c) => banish(g, h, c, true));

/** The hero does something, and the clones do it too. */
export function echo(g: Game, h: Hero, a: ActEv) {
  const E = ECHO[a.a];
  if (!E || !h.clones.length) return;
  const [at, mul, round] = E;
  h.clones.forEach((c, i) =>
    g.combat.later(at / a.sp + 0.05 + i * 0.05, () => {
      if (!h.clones.includes(c) || !h.alive) return;
      const e = near(g, c.pos, 5.5)[0];
      if (!e) return;
      if (e.dist(c.pos) > e.r + 1.5) {
        c.leap = { from: c.pos.clone(), to: beside(e, i, h), t: 0 };
        rift(g, c.leap.from, c.leap.to);
      }
      g.combat.later(c.leap ? LEAP * 0.7 : 0, () => strike(g, h, c, e, mul * weapon(h).mul, round));
    }),
  );
}
function strike(g: Game, h: Hero, c: Clone, e: Enemy, mul: number, round?: boolean) {
  if (e.dead || !h.clones.includes(c)) return;
  const f = Math.atan2(e.pos.x - c.pos.x, e.pos.z - c.pos.z),
    s = Math.random() < 0.5 ? -1 : 1,
    arc = round ? 3 : 1.5;
  c.face = f;
  g.fx.slashes.add(c.pos, f, 0.85, {
    a0: -arc * s,
    a1: arc * s,
    roll: rnd(-0.6, 0.6),
    r0: 0.4,
    r1: round ? 2.4 : 2,
    dur: 0.22,
    col: new THREE.Color(1.5, 0.6, 3),
  });
  spill(g, e.pos, 0.35, f);
  g.snd.play('swing', h.mine ? 0.3 : 0.15, 0.8);
  if (!h.mine) return;
  const hit = {
    mul: mul * (SHARE + SHARPER * h.sheet.t('mirror')),
    el: 'phys' as const,
    kb: 1,
    po: 0.4,
    quiet: true,
  };
  if (round) g.combat.blast(h, c.pos.x, c.pos.z, 2.2, hit);
  else g.combat.deal(h, e, hit, Math.sin(f), Math.cos(f));
}

const M = new THREE.Matrix4(),
  R = new THREE.Matrix4();
/** On every machine, once a frame for each hero. */
export function shadowTick(g: Game, h: Hero, dt: number) {
  if (!h.clones.length) return;
  if (g.mode !== 'run' || !h.alive || h.away) return banishAll(g, h);
  [...h.clones].forEach((c, i) => {
    c.t += dt;
    if (c.t >= c.T) return banish(g, h, c);
    const e = near(g, h.pos, 8).at(i % 2) ?? near(g, h.pos, 8)[0];
    if (c.leap) {
      c.leap.t += dt;
      const u = clamp(c.leap.t / LEAP, 0, 1);
      c.pos.lerpVectors(c.leap.from, c.leap.to, u);
      if (u >= 1) c.leap = null;
    } else {
      // It keeps beside an enemy, or else a step behind the hero
      const a = h.face + [2.4, -2.4, 3.14, 1.5][i % 4],
        to = e ? beside(e, i, h) : new THREE.Vector3(h.pos.x + Math.sin(a) * 1.4, 0, h.pos.z + Math.cos(a) * 1.4),
        d = to.sub(c.pos).setY(0),
        L = d.length();
      if (L > 0.25) c.pos.addScaledVector(d, Math.min(1, (Math.min(8, L * 6) * dt) / L));
    }
    onGround(c.pos);
    const f = e ? Math.atan2(e.pos.x - c.pos.x, e.pos.z - c.pos.z) : h.face;
    c.face += angDiff(f, c.face) * damp(12, dt);
    // The hero's own pose, turned about its feet and set down where the clone stands
    c.o.pose(0, 0);
    M.makeTranslation(-h.pos.x, -h.pos.y, -h.pos.z).premultiply(R.makeRotationY(c.face - h.face));
    c.o.m.matrix.premultiply(M).premultiply(R.makeTranslation(c.pos.x, c.pos.y, c.pos.z));
    c.o.k(0.9 * Math.min(1, c.t * 6, (c.T - c.t) * 4));
  });
}
/** Two shadows that step out to the sides of the hero for one blow. */
export function flank(g: Game, h: Hero, side: number) {
  const o = shade(g, h, new THREE.Color(VIOLET)),
    x = Math.cos(h.face) * side,
    z = -Math.sin(h.face) * side;
  spill(g, h.pos.clone().add(new THREE.Vector3(x, 0, z)), 0.5);
  let t = 0;
  g.jobs.push((dt) => {
    t += dt;
    if (t < 0.32 && h.alive) {
      o.pose(x, z);
      o.k(1 - t / 0.32);
      return true;
    }
    o.gone();
    return false;
  });
}

// ------------------------------------------------------------------ the talents. Only the owner runs these.
export function shadowAct(g: Game, h: Hero, a: ActEv) {
  const n = h.sheet.t('wake');
  if (n && a.a === 'dash') send(g, h, 'wake', h.pos, n * 0.6);
}
/** An ability was used. */
export function shadowCast(g: Game, h: Hero, ult: boolean) {
  const t = h.sheet.t;
  if (ult && t('eclipse')) {
    h.buff.eclipse = 9;
    g.pop(h.pos, 'ECLIPSE!', '#c8a0ff', 1.5);
    for (let i = 0; i < 4; i++) callClone(g, h, 9, { x: h.pos.x + Math.sin(i * 1.571) * 1.5, z: h.pos.z + Math.cos(i * 1.571) * 1.5 }, 4);
  } else if (t('shadow'))
    for (let i = 0; i <= t('legion'); i++) callClone(g, h, t('shadow') * 2, { x: h.pos.x + rnd(-1, 1), z: h.pos.z + rnd(-1, 1) });
}
/** A blow is about to land. A clone takes it, if there is one and it is time. */
export function trade(g: Game, h: Hero): boolean {
  if (!h.sheet.t('swap') || !h.clones.length || h.swapCd > 0) return false;
  h.swapCd = 8;
  h.inv = 0.7;
  const c = h.clones.reduce((a, b) => (b.pos.distanceTo(h.pos) > a.pos.distanceTo(h.pos) ? b : a));
  g.pop(h.pos, 'TRADED PLACES', '#c8a0ff', 1.1);
  send(g, h, 'swap', c.pos, 0);
  return true;
}
/** The dark around a hidden hero eats at whoever is close. */
let gloomT = 0;
export function gloom(g: Game, h: Hero, dt: number) {
  if (!h.sheet.t('gloom')) return;
  if (h.buff.veil <= 0) h.dark = false;
  else if (!h.dark) {
    h.dark = true;
    send(g, h, 'pool', h.pos, h.buff.veil);
  }
  if (!h.dark || (gloomT -= dt) > 0) return;
  gloomT = 0.5;
  for (const e of near(g, h.pos, 3.4))
    g.combat.deal(h, e, { mul: 0.3, el: 'arcane', kb: 0, quiet: true, power: true, st: { slow: 1 } }, 0, 1);
}
