import * as THREE from 'three';
import { powerCast } from '../combat/powers';
import { ATK, BASIC, charged, heavyOf, RANGE } from '../combat/actions';
import { shadowCast } from '../combat/shadows';
import { talentCast } from '../combat/talents';
import { melee, weapon } from '../combat/weapons';
import { angDiff, clamp, damp, pick, rnd } from '../engine/util';
import { waterDepth } from '../world/terrain';
import { formOf, chargesOf, formCd, isUlt, ultOf } from './spells';
import { deed, slotOpen } from './steps';
import type { Game } from './game';
import type { Hero } from './hero';
import { cooldown } from './stats';

/** Turns input into actions for the local hero, on keyboard, touch and gamepad alike. */
export class Control {
  private combo = 0;
  private comboT = 0;
  private buf = '';
  private bufT = 0;
  private bufAim: { x: number; y: number } | null = null;
  private tapT = 9;
  private was = false;
  private hWas = false;
  private hT = 9;
  private branch = 0;
  /** A fresh press during a dash turns into a dash attack. */
  private cut = false;
  private dashed = 0;
  potionCd = 0;
  auto = false;
  constructor(private g: Game) {}
  private world(x: number, y: number) {
    const p = this.g.pipe,
      r = p.right;
    return Math.atan2(r.x * x - p.view.x * 1.236 * y, r.z * x - p.view.z * 1.236 * y);
  }
  moveAngle() {
    return this.world(this.g.input.mx, this.g.input.my);
  }
  get mag() {
    return Math.min(1, Math.hypot(this.g.input.mx, this.g.input.my));
  }

  /** Where an action should point: the mouse, a dragged thumb or stick, else the best target nearby. */
  aim(range: number, pt = false, drag: { x: number; y: number } | null = null): { a: number; x: number; z: number } {
    const g = this.g,
      h = g.me,
      i = g.input,
      at = (a: number, d: number) => ({ a, x: h.pos.x + Math.sin(a) * d, z: h.pos.z + Math.cos(a) * d }),
      d0 = drag ?? (Math.hypot(i.ax, i.ay) > 0.35 ? { x: i.ax, y: i.ay } : null);
    if (d0) return at(this.world(d0.x, d0.y), range * clamp(Math.hypot(d0.x, d0.y), 0.15, 1));
    if (i.mode === 'mouse' && i.mouse.on) {
      const q = g.pipe.toGround(i.mouse.x, i.mouse.y, new THREE.Vector3()),
        dx = q.x - h.pos.x,
        dz = q.z - h.pos.z;
      return at(Math.atan2(dx, dz), clamp(Math.hypot(dx, dz), 0.3, range));
    }
    const mv = this.mag > 0.2,
      base = mv ? this.moveAngle() : h.face;
    let best = 1e9,
      r = at(base, pt ? range * 0.55 : range);
    const live = g.enemies.filter((e) => !e.away);
    for (const e of live) {
      const dx = e.pos.x - h.pos.x,
        dz = e.pos.z - h.pos.z,
        d = Math.hypot(dx, dz) - e.r;
      if (d > range) continue;
      const q = Math.atan2(dx, dz);
      let c = d + Math.abs(angDiff(q, base)) * (mv ? 1.4 : 0.6);
      if (pt) c -= live.filter((o) => o.pos.distanceToSquared(e.pos) < 9).length * 1.6 + (e.def.boss ? 6 : 0);
      if (c < best) {
        best = c;
        r = { a: q, x: e.pos.x, z: e.pos.z };
      }
    }
    if (best > 1e8)
      for (const p of g.props)
        if (p.hit && !p.gone && p.s !== 1) {
          const d = Math.hypot(p.pos.x - h.pos.x, p.pos.z - h.pos.z);
          if (d < range && d < best) {
            best = d;
            r = { a: Math.atan2(p.pos.x - h.pos.x, p.pos.z - h.pos.z), x: p.pos.x, z: p.pos.z };
          }
        }
    return r;
  }
  private send(a: string, f: number, x: number, z: number, sp = 1, n = 0) {
    const q = (v: number) => Math.round(v * 100) / 100;
    this.g.emit({ t: 'act', p: this.g.me.id, a, f: q(f), tx: q(x), tz: q(z), sp: q(sp), n, r: Math.floor(rnd(1e6)) });
  }
  private basic(h: Hero) {
    if (this.comboT <= 0) this.combo = 0;
    const c = this.combo,
      shoots = !melee(h),
      W = weapon(h),
      n = W.chain.length,
      q = W.chain[c % n],
      name = typeof q === 'string' ? q : pick(q);
    // A fresh press right as the window opens is rewarded. Holding the button always works too.
    if (c > 0 && this.tapT < 0.13 && h.open) {
      h.flow = Math.min(5, h.flow + 1);
      h.flowT = 2.2;
      this.g.onEvent('flow', h.flow);
      this.g.snd.play('tick', 0.7, 1 + h.flow * 0.12);
      if (h.flow === 5) this.g.gainStyle(4);
    }
    const t = this.aim(shoots ? 9 : 4.2);
    this.combo = (c + 1) % n;
    this.comboT = 1.1;
    this.send(name, t.a, t.x, t.z, h.tempo * W.sp, c === n - 1 ? 3 : c);
    h.act?.next();
  }
  /** Pressing starts the load, letting go releases it. A quick tap is a blow of its own. */
  private heavy(h: Hero) {
    this.branch = this.comboT > 0 ? this.combo : 0;
    const t = this.aim(melee(h) ? 4.6 : 9);
    this.send('wind', t.a, t.x, t.z, h.tempo);
  }
  private release(h: Hero) {
    const t = this.aim(melee(h) ? 4.6 : 9, true),
      n = charged(h, h.t * h.tempo);
    this.send(heavyOf(h, this.branch), t.a, t.x, t.z, Math.min(1.5, 0.35 + h.tempo * weapon(h).sp * 0.65), n);
    this.combo = 0;
    this.comboT = 0;
    deed(this.g, 'heavy');
  }
  private dashAttack(h: Hero) {
    const m = melee(h),
      t = this.aim(m ? 5 : 8);
    this.send(h.cls === 'rogue' ? 'lungecut' : h.cls === 'archer' ? 'snapfan' : m ? 'dashcut' : 'scatter', t.a, t.x, t.z, 1);
    this.combo = 1;
    this.comboT = 1.1;
  }
  cast(id: string, drag: { x: number; y: number } | null) {
    const g = this.g,
      h = g.me,
      ult = isUlt(id),
      form = formOf(g.char, id),
      T = ult ? 0 : cooldown(id, h.sheet.rank(id), h.sheet.s.cdr) * formCd(id, form);
    if (ult ? h.ult < 100 : (h.cd[id] ?? 0) > T * (chargesOf(id, form) - 1) + 0.001) {
      g.onEvent('nope', id);
      return true;
    }
    const R = RANGE[id] ?? 9,
      t = this.aim(R, !!RANGE[id], drag),
      p = new THREE.Vector3(t.x, 0, t.z);
    if (id === 'slam' || id === 'rewind' || id === 'snare' || id === 'frostmine') {
      g.map.bar(h.pos, p);
      g.map.collide(p, 0.5, 0.7);
    }
    if (ult) h.ult = 0;
    else h.cd[id] = (h.cd[id] ?? 0) + T;
    this.send(id, t.a, p.x, p.z, 1, form);
    this.combo = 0;
    talentCast(g, h, id);
    shadowCast(g, h, ult);
    powerCast(g, h, id);
    g.onEvent('cast', id);
    deed(g, ult ? 'ult' : `a${g.char.slots.indexOf(id)}`);
    return true;
  }
  private dash(h: Hero) {
    if (h.dashes <= 0) return false;
    h.dashes--;
    if (h.dashT <= 0) h.dashT = 1.05;
    const g = this.g,
      i = g.input,
      a = this.mag > 0.2 ? this.moveAngle() : i.mode === 'mouse' ? this.aim(5).a : h.face;
    h.inv = Math.max(h.inv, 0.14);
    this.send('dash', a, 0, 0);
    if (g.mode === 'run') deed(g, 'dash');
    return true;
  }
  potion() {
    const g = this.g,
      h = g.me;
    if (this.potionCd > 0 || !g.drinks || h.hp >= h.max || !h.alive) return;
    g.save.mats.herb -= 3;
    if (g.run) g.run.sips--;
    this.potionCd = 6;
    // the Rage lives on wounds, and takes them badly when they close
    g.healMe(h.max * (h.sheet.uniq.has('berserk') ? 0.25 : 0.5));
    g.fx.parts.burst(16, h.pos, 0.9, 3, { life: 0.9, s0: 0.12, s1: 0.03, r: 0.6, g: 2.8, b: 1.1 });
  }

  update(dt: number, locked: boolean) {
    const g = this.g,
      h = g.me,
      i = g.input,
      fight = g.mode === 'run';
    this.comboT -= dt;
    this.bufT -= dt;
    this.potionCd -= dt;
    this.tapT += dt;
    if (i.attack && !this.was) this.tapT = 0;
    if (i.attack && !this.was && (h.actId === 'dash' || this.dashed > 0)) this.cut = true;
    this.was = i.attack;
    this.hT += dt;
    if (i.heavy && !this.hWas) this.hT = 0;
    this.hWas = i.heavy;
    this.dashed = h.actId === 'dash' ? 0.14 : this.dashed - dt;
    if (locked || !h.alive) {
      i.press.clear();
      h.vel.multiplyScalar(Math.exp(-9 * dt));
      this.move(h, dt);
      return;
    }
    for (const [k, v] of i.press) {
      if (k === 'use') g.use();
      else if (k === 'wear') g.wearOffer();
      else if (k === 'potion') this.potion();
      else if (['dash', 'a0', 'a1', 'a2', 'ult'].includes(k)) {
        this.buf = k;
        this.bufAim = v;
        this.bufT = k === 'dash' ? 0.3 : 0.38;
      }
    }
    i.press.clear();
    const free = !h.act;
    if (this.buf && this.bufT > 0) {
      let ok = false;
      if (this.buf === 'dash')
        ok =
          !['crush', 'slam', 'charge', 'doom', 'dash', 'shadowstep', 'pounce', 'plunge', 'stormstep', 'thousand', 'execution'].includes(
            h.actId,
          ) && this.dash(h);
      else if (fight && (free || h.open || (BASIC.has(h.actId) && (!(h.actId in ATK) || h.t > 0.1)) || h.actId === 'wind')) {
        const n = this.buf === 'ult' ? 3 : +this.buf[1],
          id = n === 3 ? ultOf(g.char, h.cls) : g.char.slots[n];
        if (!slotOpen(g.save, n)) {
          g.onEvent('nope', id);
          ok = true;
        } else ok = this.cast(id, this.bufAim);
      }
      if (ok) this.buf = '';
    }
    const near =
      this.auto &&
      i.mode === 'touch' &&
      g.enemies.some((e) => !e.away && e.hold <= 0 && Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) < (melee(h) ? 1.9 : 6) + e.r) &&
      this.mag < 0.3;
    if (this.cut && h.actId !== 'dash') {
      this.cut = false;
      if (fight && (!h.act || h.open)) this.dashAttack(h);
    } else if (fight && h.actId === 'wind') {
      // The shortest load is long enough to see the weapon come back.
      if ((!i.heavy && h.t > 0.1) || h.t > 2.4) this.release(h);
    } else if (fight && this.hT < 0.3 && (!h.act || h.open || (BASIC.has(h.actId) && h.t > 0.16))) {
      this.hT = 9;
      this.heavy(h);
    } else if (fight && (i.attack || near || this.tapT < 0.12) && (!h.act || h.open)) this.basic(h);
    // ---- steering
    const m = this.mag,
      k = h.act ? h.steer : 1,
      wet = waterDepth(h.pos.x, h.pos.z) > 0.1 && g.map.def.look.fluid !== 1 ? 0.78 : 1;
    if (h.act && h.loose && m > 0.3 && !i.attack) h.end();
    if (h.actId === 'wind') {
      const t = this.aim(melee(h) ? 4.6 : 9),
        turn = 9 * dt;
      h.face += clamp(angDiff(t.a, h.face), -turn, turn);
    }
    if (h.actId === 'beam' || h.actId === 'arrowstorm') {
      const t = this.aim(9),
        turn = (h.actId === 'beam' ? 3.4 : 6) * dt;
      h.face += clamp(angDiff(t.a, h.face), -turn, turn);
    }
    if (h.actId !== 'dash' && h.actId !== 'charge') {
      if (m > 0.1 && k > 0) {
        const a = this.moveAngle(),
          v = h.speed * m * k * wet;
        if (!h.act) h.face += angDiff(a, h.face) * damp(17, dt);
        const q = damp(h.act ? 8 : 15, dt);
        h.vel.x += (Math.sin(a) * v - h.vel.x) * q;
        h.vel.z += (Math.cos(a) * v - h.vel.z) * q;
      } else if (!h.act || k > 0) h.vel.multiplyScalar(Math.exp(-13 * dt));
    }
    this.move(h, dt);
  }
  private move(h: Hero, dt: number) {
    const g = this.g,
      p = h.pos;
    p.x += h.vel.x * dt;
    p.z += h.vel.z * dt;
    if (h.actId !== 'slam' && h.actId !== 'pounce') {
      g.map.collide(p, 0.32);
      for (const q of g.props)
        if (q.solid && !q.gone) {
          const x = p.x - q.pos.x,
            z = p.z - q.pos.z,
            d = Math.hypot(x, z),
            m = q.r + 0.3;
          if (d < m && d > 1e-3) {
            p.x = q.pos.x + (x / d) * m;
            p.z = q.pos.z + (z / d) * m;
          }
        }
      if (h.solid)
        for (const e of g.enemies) {
          if (e.away || e.y > 0.8 || (e.kind === 'ghost' && e.solid <= 0)) continue;
          const x = p.x - e.pos.x,
            z = p.z - e.pos.z,
            d = Math.hypot(x, z),
            m = 0.24 + e.r * 0.8;
          if (d < m && d > 1e-3) {
            const f = (m - d) * Math.min(1, dt * 12);
            p.x += (x / d) * f;
            p.z += (z / d) * f;
          }
        }
    }
    const y = g.ground(p.x, p.z);
    p.y += (y - p.y) * damp(18, dt);
  }
}
