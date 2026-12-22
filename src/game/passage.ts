import * as THREE from 'three';
import { HeroModel } from '../entities/heromodel';
import { WATER_Y } from '../engine/globals';
import { YAW } from '../engine/pipeline';
import { clamp } from '../engine/util';
import { Portal } from '../fx/portal';
import type { Rift } from '../fx/rift/rift';
import { COLS, type RGB } from '../fx/rift/tunnel';
import { edgeAt, heightAt } from '../world/terrain';
import { FIRE } from '../world/title';
import type { Game } from './game';
import type { Hero } from './hero';

/** Seconds: the walk in, the tunnel at the least, the hole growing and shrinking. */
const WALK = 0.98,
  FALL = 0.5,
  LEAST = 0.75,
  GROW = 0.42,
  SHRINK = 0.6;
/** Metres: from hero to portal, how far behind it they go, and who shares a portal. */
const REACH = 1.75,
  BEYOND = 0.55,
  SHARE = 5,
  PACE = 4.7,
  CELL = 192;
/** Straight up the screen, so whoever walks this way goes behind the light. */
const AWAY = YAW + Math.PI;

interface Walk {
  h: Hero;
  x: number;
  z: number;
  /** Direction, length and where on the way the light is. */
  a: number;
  len: number;
  door: number;
  wait: number;
  at: number;
  out: boolean;
}

/**
 * Travel between places. The heroes walk into a portal, run through a tunnel of light for as long as the next place takes
 * to build, and walk out of a portal there. In co-op everybody loads at their own speed: whoever is ready steps out and can
 * play, and a portal stays open for the ones still on their way.
 */
export class Passage {
  private phase: 'off' | 'out' | 'load' | 'warm' | 'hold' | 'in' = 'off';
  private t = 0;
  private n = 0;
  private covered = 0;
  private shut = false;
  private walks: Walk[] = [];
  private doors: { p: Portal; keep: boolean; t: number }[] = [];
  private eye = new THREE.Vector3();
  private col = new THREE.Color();
  private warmer: Generator<void, void, void> | null = null;
  private rows: number[] = [];
  private jobs: Generator<void, void, void>[] = [];
  private pics = new Map<string, Uint8Array[]>();
  /** Seconds since this machine came to where it is now. */
  since = 0;
  constructor(
    private g: Game,
    private rift: Rift,
  ) {}
  /** The curtain is closed. Nothing of the world is shown or moves. */
  get hidden() {
    return this.phase === 'load' || this.phase === 'warm' || this.phase === 'hold';
  }
  /** On the way out of the old place: nobody fights or steers any more. */
  get leaving() {
    return this.phase === 'out';
  }

  /** Off to the place in g.pending. */
  start(to: string) {
    const g = this.g;
    this.col = tint(to);
    if (this.hidden) {
      // Called on before we even got there: build the new place instead
      this.warmer?.return();
      this.warmer = null;
      this.phase = 'load';
      this.n = 0;
      return;
    }
    this.clear();
    this.phase = 'out';
    this.t = 0;
    this.shut = false;
    // Through the camp fire it starts out golden. A portal already has the colour of the place it leads to.
    this.from = rgb(g.front ? '#ffb45a' : to);
    this.to = rgb(to);
    g.halt();
    const here = [...g.heroes.values()].filter((h) => !h.away);
    here.sort((a, b) => +b.mine - +a.mine);
    this.rows = [...g.heroes.values()].sort((a, b) => +b.mine - +a.mine).map((h) => h.id);
    if (g.quick) return;
    this.rift.team(this.rows.length);
    this.rows.forEach((id, i) => this.jobs.push(this.film(g.heroes.get(id)!, i)));
    if (g.front) {
      // From the title the way leads through the camp fire
      this.eye.copy(FIRE).setY(FIRE.y + 0.7);
      return;
    }
    this.eye.copy(g.me.pos).setY(g.me.pos.y + 0.9);
    const spots: { x: number; z: number; n: number }[] = [];
    for (const h of here) {
      if (!h.alive) continue;
      let s = spots.find((o) => Math.hypot(o.x - h.pos.x, o.z - h.pos.z) < SHARE);
      if (!s) {
        const a = way(g, h.pos.x, h.pos.z);
        s = { x: h.pos.x + Math.sin(a) * REACH, z: h.pos.z + Math.cos(a) * REACH, n: 0 };
        spots.push(s);
        const p = this.door(s.x, s.z);
        if (h.mine) this.eye.copy(p.mid);
      }
      // Always end up on the far side of the light, also when coming from beside it
      const dx = s.x - h.pos.x + Math.sin(AWAY) * BEYOND,
        dz = s.z - h.pos.z + Math.cos(AWAY) * BEYOND,
        len = Math.hypot(dx, dz);
      h.led = true;
      this.walks.push({
        h,
        x: h.pos.x,
        z: h.pos.z,
        a: Math.atan2(dx, dz),
        len,
        door: Math.max(0.1, len - BEYOND),
        wait: 0.2 + s.n++ * 0.1,
        at: 0,
        out: true,
      });
    }
    g.snd.play('summon', 0.8, 0.85);
    g.snd.play('blink', 0.5, 0.6);
  }
  private from: RGB = [1, 1, 1];
  private to: RGB = [1, 1, 1];

  /** One frame. True while the curtain is closed. */
  update(dt: number, real: number) {
    const g = this.g;
    this.since += real;
    this.shoot();
    if (this.phase === 'load') {
      // The first frames let the last words to the others get away
      if (++this.n > 2) {
        const t0 = performance.now();
        g.enter();
        this.since = 0;
        this.warmer = g.warm();
        this.phase = 'warm';
        this.covered += (performance.now() - t0) / 1000;
      }
    } else if (this.phase === 'warm') {
      if (this.warmer?.next().done) {
        const t0 = performance.now();
        this.warmer = null;
        g.settled();
        this.phase = 'hold';
        this.covered += (performance.now() - t0) / 1000;
      }
    } else if (this.phase === 'hold' && (g.quick || this.covered >= LEAST)) {
      this.arrive();
      return false;
    }
    if (this.hidden) {
      this.covered += real;
      return true;
    }
    this.t += dt;
    this.walk(dt);
    this.doors = this.doors.filter((d) => {
      d.t += dt;
      const used = this.walks.some((w) => Math.hypot(w.x - d.p.pos.x, w.z - d.p.pos.z) < SHARE + 2),
        late = d.keep && d.t < 60 && [...g.heroes.values()].some((h) => h.away);
      if (this.phase !== 'out' && !used && !late && d.t > 0.9) d.p.open = false;
      return d.p.update(dt);
    });
    return false;
  }
  /** After the camera has moved: keep the hole where the portal is on the screen. */
  aim() {
    const g = this.g;
    if (this.phase === 'out') {
      const all = g.quick ? 0 : g.front ? GROW + 0.06 : g.me.alive ? WALK : FALL;
      if (!g.quick) {
        const q = this.spot();
        if (!this.shut && this.t >= all - GROW - 0.05) {
          this.shut = true;
          this.rift.open(q.x, q.y, GROW, this.from, this.to);
          g.snd.play('dash', 0.7, 0.55);
        } else if (this.shut) this.rift.at(q.x, q.y);
      }
      if (this.t < all) return;
      this.phase = 'load';
      this.n = 0;
      this.covered = 0;
    } else if (this.phase === 'in' && !g.quick) {
      const q = this.spot();
      // The first pictures of a new place take longest, so they are drawn before anything is seen
      if (++this.n === 3) {
        this.t = 0;
        this.rift.close(q.x, q.y, SHRINK);
      } else if (this.n > 3) this.rift.at(q.x, q.y);
      if (this.n > 3 && this.t > SHRINK + 0.1) {
        this.rift.off();
        this.phase = 'off';
      }
    } else if (this.phase === 'in') this.phase = 'off';
  }
  private spot() {
    const v = this.eye.clone().project(this.g.pipe.cam);
    return { x: clamp(v.x * 0.5 + 0.5, 0.05, 0.95), y: clamp(v.y * 0.5 + 0.5, 0.05, 0.95) };
  }

  /** The place is ready: step out. */
  private arrive() {
    const g = this.g,
      me = g.me;
    this.phase = 'in';
    this.n = 0;
    this.t = 0;
    this.since = 0;
    me.away = false;
    const joined = g.arrive();
    this.eye.copy(me.pos).setY(me.pos.y + 0.9);
    if (!g.quick) {
      const p = this.emerge(me, 0.34, true);
      this.eye.copy(p.mid);
      // Whoever came first is not left standing where the light comes out
      if (joined) for (const d of this.doors) d.keep = false;
    } else g.pipe.fade = 1;
  }
  /** Somebody comes out of the light and walks to where they stand now. */
  emerge(h: Hero, wait = 0.3, keep = false) {
    const g = this.g,
      { x, z } = h.pos;
    let d = this.doors.find((o) => o.p.open && Math.hypot(o.p.pos.x - x, o.p.pos.z - z) < SHARE);
    if (!d) {
      const a = way(g, x, z);
      this.door(x + Math.sin(a) * REACH, z + Math.cos(a) * REACH);
      d = this.doors[this.doors.length - 1];
    }
    d.keep ||= keep;
    d.t = Math.min(d.t, 0.4);
    const sx = d.p.pos.x + Math.sin(AWAY) * BEYOND,
      sz = d.p.pos.z + Math.cos(AWAY) * BEYOND,
      len = Math.hypot(x - sx, z - sz);
    h.led = true;
    h.show = 0;
    this.walks = this.walks.filter((w) => w.h !== h);
    this.walks.push({ h, x: sx, z: sz, a: Math.atan2(x - sx, z - sz), len, door: BEYOND, wait, at: 0, out: false });
    h.pos.set(sx, heightAt(sx, sz), sz);
    g.snd.play('blink', h.mine ? 0.7 : 0.45, 0.8, h.mine ? undefined : h.pos);
    return d.p;
  }
  /** A friend is ready before we are: let them run on ahead in the tunnel. */
  ahead(id: number) {
    const i = this.rows.indexOf(id);
    if (i > 0) this.rift.ahead(i);
  }
  private door(x: number, z: number) {
    const p = new Portal(this.g.fx, x, z, this.col.clone());
    this.doors.push({ p, keep: false, t: 0 });
    return p;
  }
  private walk(dt: number) {
    this.walks = this.walks.filter((w) => {
      const { h } = w;
      if (this.g.heroes.get(h.id) !== h) return false;
      h.face = w.a;
      h.inv = Math.max(h.inv, 1);
      if ((w.wait -= dt) > 0) {
        h.vel.set(0, 0, 0);
        return true;
      }
      // Those who stood furthest from the light run faster, so that all are through in time
      w.at = Math.min(w.len, w.at + dt * (w.out ? Math.max(PACE, w.len / 0.5) : PACE));
      const s = Math.sin(w.a),
        c = Math.cos(w.a),
        done = w.at >= w.len;
      h.pos.x = w.x + s * w.at;
      h.pos.z = w.z + c * w.at;
      h.pos.y = heightAt(h.pos.x, h.pos.z);
      h.vel.set(done && w.out ? 0 : s * PACE, 0, done && w.out ? 0 : c * PACE);
      const u = clamp((w.at - w.door) / 0.3 + 0.35, 0, 1);
      h.show = w.out ? 1 - u : u;
      if (!done || w.out) return true;
      h.led = false;
      h.show = 1;
      return false;
    });
  }
  /** The old place is about to go, with everything in it. */
  clear() {
    for (const w of this.walks) {
      w.h.led = false;
      w.h.show = 1;
    }
    this.walks = [];
    for (const d of this.doors) d.p.dispose();
    this.doors = [];
  }

  // ---- pictures of the running heroes for the tunnel, one a frame while they walk in
  private shoot() {
    const j = this.jobs[0];
    if (j && j.next().done) this.jobs.shift();
  }
  private *film(h: Hero, row: number): Generator<void, void, void> {
    const g = this.g,
      key = h.cls + JSON.stringify(h.gear),
      had = this.pics.get(key);
    if (had) {
      had.forEach((px, i) => this.rift.pic(row, i, CELL, px));
      return;
    }
    const m = new HeroModel(h.cls, h.gear),
      at = new THREE.Vector3(),
      v = new THREE.Vector3(Math.sin(AWAY) * 5, 0, Math.cos(AWAY) * 5),
      out: Uint8Array[] = [];
    for (let i = 0; i < 24; i++) m.update(1 / 30, at, AWAY, v);
    m.group.position.y -= 1.02;
    yield;
    const step = m.stride(5) / COLS;
    for (let i = 0; i < COLS; i++) {
      const holder = new THREE.Group(),
        P = g.pipe,
        { pitch, yaw } = P;
      m.group.position.set(0, 0, 0);
      for (let k = 0; k < 3; k++) m.update(step / 3, at, AWAY, v);
      m.group.position.y -= 1.02;
      holder.add(m.group);
      P.pitch = 0.26;
      P.yaw = YAW;
      void P.spriteSoon(holder, CELL, 1.2).then((px) => {
        out[i] = px;
        this.rift.pic(row, i, CELL, px);
      });
      P.pitch = pitch;
      P.yaw = yaw;
      yield;
    }
    m.dispose();
    if (this.pics.size > 5) this.pics.delete(this.pics.keys().next().value!);
    this.pics.set(key, out);
  }
}
/** A direction from here with room for a portal, as near to straight up the screen as possible. */
function way(g: Game, x: number, z: number) {
  const p = new THREE.Vector3();
  for (const o of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
    const a = AWAY + o;
    let ok = true;
    for (const d of [0.9, REACH, REACH + BEYOND]) {
      const px = x + Math.sin(a) * d,
        pz = z + Math.cos(a) * d;
      p.set(px, 0, pz);
      g.map.collide(p, 0.35, 0);
      if (Math.hypot(p.x - px, p.z - pz) > 0.02 || edgeAt(px, pz) > -0.3 || heightAt(px, pz) < WATER_Y) ok = false;
    }
    if (ok) return a;
  }
  return AWAY;
}
const rgb = (c: string): RGB => {
    const k = new THREE.Color(c).convertLinearToSRGB();
    return [k.r, k.g, k.b];
  },
  tint = (c: string) => {
    const k = new THREE.Color(c);
    return k.multiplyScalar(2.6 / Math.max(k.r, k.g, k.b));
  };
