import * as THREE from 'three';
import type { Rig } from '../engine/rig';
import { LAYER, WATER_Y } from '../engine/globals';
import { angDiff, damp, part, pick, rnd } from '../engine/util';
import { SHAPE, type Fx } from '../fx/fx';
import type { Sound } from '../audio';
import { box, CLOTH, cyl, GOLD, PLANK } from './buildings';
import { Animal, Person, spinner, type Act, type Dress } from './folk';
import { heightAt } from './terrain';
import { CAST, HENS, KIDS, LINES, PATHS, POND, SPOTS, WALKERS, type Role, type SpotId } from './town';
import type { GameMap } from './world';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
interface Walker {
  p: Person;
  at: number;
  from: number;
  wait: number;
  v: number;
  stuck: number;
}
interface Local {
  p: Person;
  r?: Role;
  lines: readonly string[];
  cool: number;
}
export interface Bark {
  at: THREE.Vector3;
  txt: string;
  t: number;
}

/** Everything in Lyktheim that moves on its own. Runs separately on each player's machine. */
export class TownLife {
  barks: Bark[] = [];
  private group = new THREE.Group();
  private people: Local[] = [];
  private keepers = new Map<SpotId, Local>();
  private walkers: Walker[] = [];
  private kids: Person[] = [];
  private dog: Animal;
  private doves: Animal[] = [];
  private ducks: Animal[] = [];
  private hens: Animal[] = [];
  private pets: Animal[] = [];
  private spin: { r: Rig; v: number }[] = [];
  private greeted: SpotId | null = null;
  private quiet = 2;
  private t = 0;

  constructor(
    scene: THREE.Scene,
    private map: GameMap,
    private fx: Fx,
    private snd: Sound,
    private mobile: boolean,
    /** How many maps are cleared, so people can talk about it. */
    private won: number,
  ) {
    scene.add(this.group);
    for (const s of SPOTS)
      if (s.npc) {
        const l = this.person(s.npc.look, s.npc.act, s.npc.x, s.npc.z, s.npc.face, s.npc.greet);
        this.keepers.set(s.id, l);
      }
    for (const r of CAST) this.person(r.look, r.act, r.x, r.z, r.face, r.lines ?? LINES.any, r);
    (mobile ? WALKERS.slice(0, 7) : WALKERS).forEach((d, i) => {
      const at = (i * 5 + 1) % PATHS.length,
        n = PATHS[at],
        l = this.person(d, 'idle', n.x, n.z, rnd(6.28), LINES.any);
      this.walkers.push({ p: l.p, at, from: at, wait: rnd(4), v: rnd(0.95, 1.45), stuck: 0 });
    });
    KIDS.forEach((d, i) => this.kids.push(this.person(d, 'idle', -3.4 + i, 12.4, 0, LINES.kid).p));
    this.dog = this.animal('dog', '#b8783a', -2, 14);
    for (let i = 0; i < 9; i++)
      this.doves.push(this.animal('dove', pick(['#a8b0c0', '#c8ccd8', '#8a90a4', '#e8e4e0']), rnd(-5.2, -3.2), rnd(1, 4)));
    for (let i = 0; i < 4; i++) {
      const d = this.animal('duck', i % 2 ? '#a88a6a' : '#c8c4bc', POND[0] + rnd(-2, 2), POND[1] + rnd(-1, 1), i > 1 ? 0.75 : 1.05);
      d.mode = 'swim';
      this.ducks.push(d);
    }
    for (let i = 0; i < 5; i++)
      this.hens.push(this.animal('hen', pick(['#c8703a', '#e8dcc8', '#8a4a2a']), HENS[0] + rnd(-1, 1), HENS[1] + rnd(-1, 1)));
    for (const [kind, c, x, y, z, f] of [
      ['cat', '#c8803a', 11.5, 0.74, -11.4, 0.6],
      ['cat', '#3a3640', -12.4, 0.12, 10.2, 1.2],
    ] as const) {
      const a = this.animal(kind, c, x, z);
      a.mode = 'nap';
      a.y = y;
      a.face = f;
      this.pets.push(a);
    }
    const h = this.animal('horse', '#8a5a3a', 12.75, 1.35);
    h.face = 2.356;
    this.pets.push(h);
    this.machines();
    for (const a of [...this.doves, ...this.ducks, ...this.hens]) a.rig.mesh.layers.disable(LAYER.SHADOW);
    // only what stands close to the pond can show up in it
    for (const o of [...map.group.children, ...this.group.children] as THREE.Mesh[]) {
      if (!o.layers.isEnabled(LAYER.REFLECT)) continue;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); // leaves bring their own
      const b = o.geometry.boundingSphere!;
      if (Math.hypot(o.position.x + b.center.x - POND[0], o.position.z + b.center.z - POND[1]) < b.radius + 8) continue;
      o.layers.disable(LAYER.REFLECT);
      o.layers.enable(LAYER.MAIN);
    }
  }
  /** Is any of the pond in the picture? Its mirrored view costs as much as a whole extra pass. */
  wet(view: THREE.Vector3, half: { x: number; y: number }) {
    const x = Math.abs(POND[0] - view.x - (POND[1] - view.z)) * Math.SQRT1_2,
      z = Math.abs(POND[0] - view.x + (POND[1] - view.z)) * Math.SQRT1_2;
    return x < half.x + POND[2] * 1.3 && z < half.y / 0.588 + POND[3] * 1.3;
  }

  private person(d: Dress, act: Act, x: number, z: number, face: number, lines: readonly string[], r?: Role): Local {
    const p = new Person(d);
    p.place(x, heightAt(x, z) + (r?.y ?? 0), z, face);
    p.act = act;
    p.update(0.016);
    this.group.add(p.rig.mesh);
    const l = { p, r, lines, cool: 0 };
    this.people.push(l);
    return l;
  }
  private animal(k: Animal['kind'], c: string, x: number, z: number, s = 1) {
    const a = new Animal(k, c, s);
    a.pos.set(x, heightAt(x, z), z);
    a.home.copy(a.pos);
    a.goal.copy(a.pos);
    a.update(0.016);
    this.group.add(a.rig.mesh);
    return a;
  }
  private machines() {
    // mill sails behind the smithy
    const s = [part(cyl(0.3, 0.3, 0.6, 10, [0, 0, 0]).rotateX(1.57), '#4a3020', PLANK)];
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571;
      s.push(
        part(box(0.16, 4.6, 0.12, [0, 2.3, 0]).rotateZ(a), '#5a3a20', PLANK),
        part(box(0.95, 3.5, 0.05, [0.5, 2.75, 0.04]).rotateZ(a), '#e0d4b8', CLOTH),
      );
      for (let j = 0; j < 5; j++) s.push(part(box(1.05, 0.07, 0.08, [0.48, 1.1 + j * 0.8, 0.02]).rotateZ(a), '#5a3a20', PLANK));
    }
    this.spin.push({ r: spinner(s, -21.9, 7.3, -7.4, 1.1), v: 0.5 });
    // the smith's grindstone
    this.spin.push({
      r: spinner(
        [
          part(cyl(0.34, 0.34, 0.12, 16, [0, 0, 0]).rotateX(1.57), '#8a8680', { pat: 2 }),
          part(box(0.1, 0.1, 0.2), '#d9a441', GOLD),
          part(box(0.3, 0.05, 0.04, [0.12, 0, 0.13]), '#5a3a20'),
        ],
        -12.6,
        0.72,
        -5.6,
        0.4,
      ),
      v: 3.2,
    });
    for (const q of this.spin) {
      q.r.pose();
      this.group.add(q.r.mesh);
    }
  }

  /** Where everyone in the picture stands. */
  feet() {
    return this.people.filter((l) => l.p.rig.mesh.visible).map((l) => l.p.pos);
  }
  say(l: Local, txt: string) {
    this.barks = this.barks.filter((b) => b.at !== l.p.pos);
    this.barks.push({ at: l.p.pos, txt, t: 3.4 });
    l.cool = rnd(18, 30);
    this.quiet = rnd(3.5, 6);
  }

  update(dt: number, hero: THREE.Vector3, near: SpotId | null, view: THREE.Vector3, half: { x: number; y: number }, talk: boolean) {
    this.t += dt;
    this.quiet -= dt;
    this.barks = this.barks.filter((b) => (b.t -= dt) > 0);
    // people outside the picture keep their place in time but are neither posed nor drawn
    const seen = (p: THREE.Vector3) => {
      const x = p.x - view.x,
        z = p.z - view.z;
      return Math.abs(x - z) * Math.SQRT1_2 < half.x + 1.6 && Math.abs(x + z) * Math.SQRT1_2 < half.y / 0.588 + 3;
    };
    for (const w of this.walkers) this.walk(w, dt, hero);
    this.play(dt, hero);
    let best: Local | null = null,
      bd = 2.6;
    for (const l of this.people) {
      const p = l.p,
        on = seen(p.pos);
      l.cool -= dt;
      p.rig.mesh.visible = on;
      // phones skip the shadows of people towards the edge of the picture
      if (!this.mobile || Math.hypot(p.pos.x - view.x, p.pos.z - view.z) < 6) p.rig.mesh.layers.enable(LAYER.SHADOW);
      else p.rig.mesh.layers.disable(LAYER.SHADOW);
      if (!on) {
        p.skip(dt);
        continue;
      }
      const dx = hero.x - p.pos.x,
        dz = hero.z - p.pos.z,
        d = Math.hypot(dx, dz),
        still = p.vel.lengthSq() < 0.01,
        seated = p.act === 'sit' || p.act === 'drink' || p.act === 'fish' || p.act === 'feed';
      // people notice a hero walking up: first the eyes, then the shoulders
      const a = angDiff(Math.atan2(dx, dz), p.face);
      p.look = d < 4.2 && p.act !== 'spar' && Math.abs(a) < 2 ? Math.max(-1, Math.min(1, a)) : 0;
      if (still && !this.kids.includes(p)) {
        const turn =
          l.r?.fixed || seated || p.act === 'spar'
            ? 0
            : d < 3 && p.act !== 'hammer' && p.act !== 'sweep'
              ? Math.max(-0.8, Math.min(0.8, angDiff(p.rest + a + p.face - p.rest, p.rest)))
              : 0;
        p.face += angDiff(p.rest + turn, p.face) * damp(4, dt);
      }
      p.update(dt);
      this.effects(p, d);
      if (d < bd && l.cool <= 0) {
        bd = d;
        best = l;
      }
    }
    if (near && near !== this.greeted) {
      const k = this.keepers.get(near);
      if (k && talk) this.say(k, pick(k.lines));
      this.greeted = near;
    } else if (!near) {
      this.greeted = null;
      if (best && this.quiet <= 0 && talk)
        this.say(best, pick(this.won > 0 && Math.random() < 0.35 && best.lines === LINES.any ? LINES.won : best.lines));
    }
    this.beasts(dt, hero, seen);
    for (const q of this.spin) {
      q.r.b.hub.rotation.z += q.v * dt;
      q.r.pose();
    }
    this.air(dt, view);
  }

  /** Stroll from corner to corner, stop now and then, give way to the hero. */
  private walk(w: Walker, dt: number, hero: THREE.Vector3) {
    const p = w.p;
    if ((w.wait -= dt) > 0) {
      p.vel.multiplyScalar(Math.exp(-8 * dt));
      if (w.wait <= 0) p.act = 'idle';
      return;
    }
    const n = PATHS[w.at],
      dx = n.x - p.pos.x,
      dz = n.z - p.pos.z,
      d = Math.hypot(dx, dz);
    if (d < 0.7 || w.stuck > 1.2) {
      const from = w.from,
        next = n.to.filter((i) => i !== from || n.to.length === 1);
      w.from = w.at;
      w.at = pick(w.stuck > 1.2 ? n.to : next);
      w.stuck = 0;
      if (Math.random() < 0.3) {
        w.wait = rnd(2, 6);
        p.act = p.d.item ? 'idle' : pick<Act>(['idle', 'talk']);
        p.rest = p.face;
      }
      return;
    }
    const v = V(dx / d, 0, dz / d);
    const avoid = (x: number, z: number, r: number, k: number) => {
      const ax = p.pos.x - x,
        az = p.pos.z - z,
        q = Math.hypot(ax, az);
      if (q > r || q < 1e-3) return;
      const f = ((1 - q / r) * k) / q;
      // step to the side as well as back, so two people pass each other
      v.x += ax * f + az * f * 0.7;
      v.z += az * f - ax * f * 0.7;
    };
    avoid(hero.x, hero.z, 1.5, 2.4);
    for (const o of this.people) if (o.p !== p) avoid(o.p.pos.x, o.p.pos.z, 0.95, 1.3);
    v.normalize().multiplyScalar(w.v);
    p.vel.lerp(v, damp(5, dt));
    const x = p.pos.x,
      z = p.pos.z;
    p.pos.addScaledVector(p.vel, dt);
    this.map.collide(p.pos, 0.26);
    p.pos.y = heightAt(p.pos.x, p.pos.z);
    w.stuck = Math.hypot(p.pos.x - x, p.pos.z - z) < w.v * dt * 0.35 ? w.stuck + dt : 0;
    p.face += angDiff(Math.atan2(p.vel.x, p.vel.z), p.face) * damp(7, dt);
    p.rest = p.face;
    // strollers show up in the pond while they pass it
    p.rig.mesh.layers.set(Math.hypot(p.pos.x - POND[0], p.pos.z - POND[1]) < 9 ? LAYER.REFLECT : LAYER.MAIN);
    p.rig.mesh.layers.enable(LAYER.SHADOW);
  }

  /** Children race around the old oak with the dog at their heels. */
  private play(dt: number, hero: THREE.Vector3) {
    const o = V(-3.6, 0, 12.6),
      run = (Math.sin(this.t * 0.21) + 1) / 2;
    this.kids.forEach((p, i) => {
      const a = this.t * 0.95 + i * 0.85 + Math.sin(this.t * 0.7 + i) * 0.3,
        r = 2.25 + Math.sin(this.t * 0.9 + i * 2) * 0.22,
        g = V(o.x + Math.cos(a) * r, 0, o.z + Math.sin(a) * r),
        d = Math.hypot(g.x - p.pos.x, g.z - p.pos.z),
        v = Math.min(3.1, d * 3) * (run > 0.12 ? 1 : 0);
      if (v > 0.05) {
        const q = V((g.x - p.pos.x) / d, 0, (g.z - p.pos.z) / d);
        const hx = p.pos.x - hero.x,
          hz = p.pos.z - hero.z,
          h = Math.hypot(hx, hz);
        if (h < 1 && h > 0.01) q.add(V((hx / h) * 1.2, 0, (hz / h) * 1.2)).normalize();
        p.vel.lerp(q.multiplyScalar(v), damp(8, dt));
        p.face += angDiff(Math.atan2(p.vel.x, p.vel.z), p.face) * damp(10, dt);
      } else p.vel.multiplyScalar(Math.exp(-6 * dt));
      p.act = p.vel.lengthSq() < 0.05 ? (i ? 'dance' : 'idle') : 'idle';
      p.pos.addScaledVector(p.vel, dt);
      this.map.collide(p.pos, 0.2);
      p.pos.y = heightAt(p.pos.x, p.pos.z);
    });
    const k = this.kids[this.kids.length - 1];
    this.dog.goal.set(k.pos.x - Math.sin(k.face) * 0.9, 0, k.pos.z - Math.cos(k.face) * 0.9);
    this.dog.go(dt, 3.3, 9);
    this.map.collide(this.dog.pos, 0.2);
    this.dog.pos.y = heightAt(this.dog.pos.x, this.dog.pos.z);
  }

  private effects(p: Person, d: number) {
    if (!p.struck) return;
    const loud = Math.max(0, 1 - d / 13) ** 2;
    if (p.act === 'hammer') {
      const at = V(p.pos.x + Math.sin(p.face) * 0.72, p.pos.y + 0.86, p.pos.z + Math.cos(p.face) * 0.72);
      this.fx.parts.burst(12, at, 2.2, 3, {
        life: 0.5,
        s0: 0.05,
        s1: 0.015,
        r: 3.4,
        g: 1.7,
        b: 0.5,
        grav: 9,
        shape: SHAPE.SPARK,
        stretch: 0.05,
      });
      this.fx.flash(at, 3.4, 0.16, [2.6, 1.3, 0.4]);
      if (loud > 0.02) this.snd.play('clank', 0.32 * loud, 1.25);
    } else if (p.act === 'spar' && loud > 0.02) this.snd.play('land', 0.22 * loud, 1.7);
  }

  private beasts(dt: number, hero: THREE.Vector3, seen: (p: THREE.Vector3) => boolean) {
    for (const a of this.pets) if ((a.rig.mesh.visible = seen(a.pos))) a.update(dt);
    if ((this.dog.rig.mesh.visible = seen(this.dog.pos))) this.dog.update(dt);
    // pigeons take off when someone runs through them, and settle again
    for (const a of this.doves) {
      const d = Math.hypot(a.pos.x - hero.x, a.pos.z - hero.z);
      if (a.mode === 'free') {
        if (d < 1.7) {
          a.mode = 'fly';
          a.wait = rnd(5, 9);
          const r = Math.atan2(a.pos.x - hero.x, a.pos.z - hero.z) + rnd(-0.7, 0.7);
          a.goal.set(a.pos.x + Math.sin(r) * 16, 0, a.pos.z + Math.cos(r) * 16);
          for (let i = 0; i < 2; i++)
            this.fx.parts.add({
              x: a.pos.x,
              y: a.pos.y + 0.4,
              z: a.pos.z,
              vx: rnd(-1, 1),
              vy: 1.3,
              vz: rnd(-1, 1),
              drag: 2,
              grav: 1,
              sway: 0.6,
              spin: 3,
              life: 1.6,
              s0: 0.09,
              s1: 0.09,
              shape: SHAPE.LEAF,
              add: 0,
              r: 0.7,
              g: 0.72,
              b: 0.8,
            });
          this.snd.play('swing', 0.22, 2.1);
        } else if ((a.wait -= dt) < 0 && a.go(dt, 0.55)) {
          a.wait = rnd(0.8, 4);
          a.goal.set(a.home.x + rnd(-1.1, 1.1), 0, a.home.z + rnd(-1.1, 1.1));
        } else if (a.wait > 0) a.vel.set(0, 0, 0);
        a.pos.y = heightAt(a.pos.x, a.pos.z);
      } else {
        a.wait -= dt;
        const back = a.wait < 2.4;
        if (back) a.goal.copy(a.home);
        const e = Math.hypot(a.goal.x - a.pos.x, a.goal.z - a.pos.z);
        a.go(dt, back ? Math.max(2, Math.min(7, e * 1.5)) : 6.5, 5);
        a.y += ((back ? Math.min(6, e * 0.8) : 6.5) - a.y) * damp(back ? 3 : 1.4, dt);
        if (back && e < 0.35 && a.y < 0.3) {
          if (Math.hypot(a.home.x - hero.x, a.home.z - hero.z) < 2.4) a.wait = 5;
          else {
            a.mode = 'free';
            a.y = 0;
            a.wait = rnd(2);
          }
        }
      }
      if ((a.rig.mesh.visible = seen(a.pos))) a.update(dt);
    }
    for (const a of this.ducks) {
      if (a.go(dt, 0.42, 1.4)) {
        const q = rnd(6.28),
          k = Math.sqrt(Math.random());
        const u = Math.cos(q) * k * POND[2] * 0.66,
          v = Math.sin(q) * k * POND[3] * 0.6;
        a.goal.set(POND[0] + (u + v) * 0.707, 0, POND[1] + (v - u) * 0.707);
      }
      a.pos.y = WATER_Y - 0.03;
      if (Math.random() < dt * 1.1) this.fx.ripple(a.pos.x, a.pos.z, 0.35);
      if ((a.rig.mesh.visible = seen(a.pos))) a.update(dt);
    }
    for (const a of this.hens) {
      const d = Math.hypot(a.pos.x - hero.x, a.pos.z - hero.z),
        flee = d < 1.3;
      if (flee) {
        a.wait = 0;
        a.goal.set(a.pos.x + ((a.pos.x - hero.x) / d) * 1.5, 0, a.pos.z + ((a.pos.z - hero.z) / d) * 1.5);
      }
      if ((a.wait -= dt) < 0) {
        if (a.go(dt, flee ? 2.6 : 0.6, 9)) {
          a.wait = rnd(1, 5);
          a.goal.set(a.home.x + rnd(-1.3, 1.3), 0, a.home.z + rnd(-1.3, 1.3));
        }
        this.map.collide(a.pos, 0.15);
      } else a.vel.set(0, 0, 0);
      a.pos.y = heightAt(a.pos.x, a.pos.z);
      if ((a.rig.mesh.visible = seen(a.pos))) a.update(dt);
    }
  }

  /** Water, steam, forge embers and the paper lanterns the town is named after. */
  private air(dt: number, view: THREE.Vector3) {
    const P = this.fx.parts,
      at = (x: number, z: number, r = 14) => Math.hypot(x - view.x, z - view.z) < r,
      on = (rate: number) => Math.random() < dt * rate,
      y0 = heightAt(0, 0);
    if (at(0, 0)) {
      for (let i = 0; i < 4; i++) {
        const a = i * 1.571 + 0.0;
        if (on(34))
          P.add({
            x: Math.cos(a) * 0.86,
            y: y0 + 1.0,
            z: Math.sin(a) * 0.86,
            vx: Math.cos(a) * 1.75 + rnd(-0.1, 0.1),
            vy: 1.5,
            vz: Math.sin(a) * 1.75 + rnd(-0.1, 0.1),
            grav: 6.4,
            life: 0.62,
            s0: 0.085,
            s1: 0.06,
            add: 0.55,
            r: 0.55,
            g: 0.85,
            b: 1.0,
            a: 0.8,
            stretch: 0.03,
          });
        if (on(9))
          P.add({
            x: Math.cos(a) * 1.95 + rnd(-0.15, 0.15),
            y: y0 + 0.74,
            z: Math.sin(a) * 1.95 + rnd(-0.15, 0.15),
            vy: 0.7,
            grav: 3,
            life: 0.4,
            s0: 0.07,
            s1: 0.03,
            add: 0.4,
            r: 0.8,
            g: 0.95,
            b: 1.0,
          });
      }
      for (let i = 0; i < 10; i++)
        if (on(7)) {
          const a = i * 0.628 + rnd(0.2);
          P.add({
            x: Math.cos(a) * 1.4,
            y: y0 + 1.66,
            z: Math.sin(a) * 1.4,
            vx: Math.cos(a) * 0.25,
            vz: Math.sin(a) * 0.25,
            grav: 5,
            life: 0.58,
            s0: 0.07,
            s1: 0.05,
            add: 0.5,
            r: 0.5,
            g: 0.8,
            b: 0.95,
            a: 0.8,
          });
        }
    }
    // forge
    if (at(-15.0, -3.1)) {
      if (on(16))
        P.add({
          x: -15.05 + rnd(-0.35, 0.35),
          y: 1.15,
          z: -2.9 + rnd(-0.3, 0.3),
          vy: rnd(0.8, 1.8),
          sway: 0.5,
          life: rnd(0.6, 1.4),
          s0: 0.055,
          s1: 0.02,
          r: 3.2,
          g: 1.3,
          b: 0.3,
        });
      if (on(10))
        P.add({
          x: -15.05 + rnd(-0.3, 0.3),
          y: 1.1,
          z: -2.9 + rnd(-0.25, 0.25),
          vy: 0.9,
          life: 0.5,
          s0: 0.3,
          s1: 0.06,
          shape: SHAPE.FLAME,
          r: 2.4,
          g: 0.9,
          b: 0.2,
        });
    }
    // the herb wife's cauldron
    if (at(7.6, -11.4) && on(5))
      P.add({
        x: 7.6 + rnd(-0.2, 0.2),
        y: 0.95,
        z: -11.4 + rnd(-0.2, 0.2),
        vy: 0.6,
        vx: 0.15,
        sway: 0.3,
        life: 1.7,
        s0: 0.14,
        s1: 0.55,
        shape: SHAPE.PUFF,
        add: 0.35,
        r: 0.3,
        g: 0.75,
        b: 0.4,
        a: 0.35,
      });
    // sparks circle in the gate
    if (at(-13.4, -13.4) && on(22)) {
      const a = rnd(6.28),
        r = rnd(0.3, 1.5);
      P.add({
        x: -13.4 + Math.cos(a) * r * 0.707,
        y: 1.0 + rnd(0, 3),
        z: -13.4 - Math.cos(a) * r * 0.707,
        vx: 0.3,
        vz: 0.3,
        vy: rnd(0.2, 0.8),
        sway: 0.6,
        life: rnd(0.8, 1.8),
        s0: 0.09,
        s1: 0.02,
        r: 0.6,
        g: 1.8,
        b: 3.2,
      });
    }
    // rising paper lanterns, far and near
    if (on(0.42)) {
      const a = rnd(6.28),
        r = rnd(4, 11);
      P.add({
        x: view.x + Math.cos(a) * r,
        y: rnd(0.8, 3),
        z: view.z + Math.sin(a) * r,
        vx: 0.18,
        vy: 0.5,
        vz: 0.05,
        sway: 0.25,
        life: 11,
        s0: 0.24,
        s1: 0.13,
        shape: SHAPE.PIXEL,
        r: 2.6,
        g: 1.35,
        b: 0.42,
        a: 0.95,
      });
    }
  }

  dispose() {
    for (const l of this.people) l.p.rig.dispose();
    for (const a of [this.dog, ...this.doves, ...this.ducks, ...this.hens, ...this.pets]) a.rig.dispose();
    for (const q of this.spin) q.r.dispose();
    this.group.removeFromParent();
  }
}
