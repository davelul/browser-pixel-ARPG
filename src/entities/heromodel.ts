import * as THREE from 'three';
import { LAYER } from '../engine/globals';
import { ghostMat, solidMat, solidUniforms, veil } from '../engine/materials';
import { BoneMesh } from '../engine/rig';
import { clamp, damp, lerp } from '../engine/util';
import { castAndReflect } from '../world/kit';
import { heightAt } from '../world/terrain';
import { CH, CLIPS, CROSS, sample, type Clip, type ClipName, type Pose } from './anim';
import { buildGear, capeStyle, HERO_PARTS, type Cls, type Gear, type Look, type WeaponKind } from './gear';
import { BUILD, kindOf, STANCES, type Build, type Stance } from './stance';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RAD = Math.PI / 180;
/** Direction for an angle measured to the right of forward (+Z). */
const dir = (deg: number, out = V()) => out.set(-Math.sin(deg * RAD), 0, Math.cos(deg * RAD));

/** Small verlet cloth used for the cape. */
class Cape {
  mesh: THREE.Mesh;
  private W = 9;
  private H = 12;
  private p: THREE.Vector3[] = [];
  private q: THREE.Vector3[] = [];
  private rest = 0.0764;
  private init = false;
  private pos: THREE.BufferAttribute;
  private len = 1;
  private rag = false;
  constructor(mat: THREE.Material) {
    const g = new THREE.PlaneGeometry(1, 1, this.W - 1, this.H - 1),
      n = this.W * this.H;
    for (let i = 0; i < n; i++) {
      this.p.push(V());
      this.q.push(V());
    }
    g.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aMat', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    this.pos = g.attributes.position as THREE.BufferAttribute;
    this.mesh = castAndReflect(new THREE.Mesh(g, mat));
    this.mesh.frustumCulled = false;
  }
  /** Cut and colour the cloth. An empty slot hides it. */
  dye(L: Look, scale: number) {
    this.mesh.visible = L.v >= 0;
    if (L.v < 0) return;
    const s = capeStyle(L),
      a = new THREE.Color(L.cloth),
      b = a.clone().multiplyScalar(0.55),
      hem = new THREE.Color(s.hem),
      band = s.band ? new THREE.Color(s.band) : null,
      { aCol, aMat } = this.mesh.geometry.attributes;
    this.len = s.len * scale;
    this.rag = s.rag;
    for (let i = 0; i < this.p.length; i++) {
      const y = Math.floor(i / this.W),
        x = i % this.W,
        last = y === this.H - 1,
        k = last ? hem : band && x === (this.W - 1) / 2 && y > 0 ? band : a.clone().lerp(b, (y / this.H) * 0.8);
      aCol.setXYZ(i, k.r, k.g, k.b);
      aMat.setXYZW(i, 0, last ? s.glow : 0, 3, 0);
    }
    aCol.needsUpdate = aMat.needsUpdate = true;
  }
  step(dt: number, l: THREE.Vector3, r: THREE.Vector3, back: THREE.Vector3, ctr: THREE.Vector3, time: number) {
    const { W, H, p, q } = this,
      d = V(),
      flo = heightAt(ctr.x, ctr.z) + 0.04,
      rest = this.rest * this.len;
    if (!this.init || p[0].distanceToSquared(l) > 4) {
      for (let i = 0; i < p.length; i++) {
        const u = (i % W) / (W - 1),
          v = Math.floor(i / W);
        p[i].lerpVectors(l, r, u).addScaledVector(back, v * 0.022);
        p[i].y -= v * rest;
        q[i].copy(p[i]);
      }
      this.init = true;
    }
    // A dash or a leap outruns the solver, so the cloth is carried along for the part beyond a fast run
    d.copy(l).sub(p[0]);
    const far = d.length(),
      ride = 12 * Math.max(dt, 0.004);
    if (far > ride) {
      d.multiplyScalar(1 - ride / far);
      for (let i = 0; i < p.length; i++) {
        p[i].add(d);
        q[i].add(d);
      }
    }
    const n = Math.min(5, Math.max(1, Math.ceil(dt / 0.012))),
      h = Math.min(dt, 0.06) / n;
    const link = (a: number, b: number, L: number) => {
      d.copy(p[b]).sub(p[a]);
      const m = d.length() || 1e-4,
        f = (m - L) / m;
      if (a < W) p[b].addScaledVector(d, -f);
      else {
        p[a].addScaledVector(d, f * 0.5);
        p[b].addScaledVector(d, -f * 0.5);
      }
    };
    for (let s = 0; s < n; s++) {
      for (let i = W; i < p.length; i++) {
        d.copy(p[i]).sub(q[i]).multiplyScalar(0.955);
        q[i].copy(p[i]);
        p[i].add(d);
        p[i].y -= 13 * h * h;
        const g = Math.sin(time * 3.2 + p[i].y * 5 + (i % W) * 0.5);
        p[i].x += (1.5 + g * 1.3) * h * h;
        p[i].addScaledVector(back, (1.8 + g * 1.1) * h * h);
      }
      for (let k = 0; k < 4; k++) {
        for (let x = 0; x < W; x++) {
          const u = x / (W - 1);
          p[x].lerpVectors(l, r, u).addScaledVector(back, Math.sin(u * 3.14) * 0.05);
        }
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            const i = y * W + x;
            if (y) link(i - W, i, this.rag && y === H - 1 ? rest * (x % 2 ? 0.25 : 1.7) : rest);
            if (x && y) link(i - 1, i, 0.0465 + y * 0.0034);
          }
        for (let i = W; i < p.length; i++) {
          const e = p[i];
          d.set(e.x - ctr.x, 0, e.z - ctr.z);
          const m = d.dot(back),
            min = 0.17 + Math.floor(i / W) * 0.0058 * (this.len < 1 ? 2.4 : 1);
          if (m < min) e.addScaledVector(back, (min - m) * 0.6);
          if (e.y < flo) e.y = flo;
        }
      }
      // Whatever slack the passes left is taken out from the top, so no thread is ever longer than the cloth
      for (let i = W; i < p.length; i++) {
        d.copy(p[i]).sub(p[i - W]);
        const m = d.length(),
          max = rest * (this.rag && i >= p.length - W ? 1.9 : 1.2);
        if (m <= max) continue;
        d.multiplyScalar(max / m - 1);
        p[i].add(d);
        q[i].add(d);
      }
    }
    for (let i = 0; i < p.length; i++) this.pos.setXYZ(i, p[i].x, p[i].y, p[i].z);
    this.pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    // Keep cloth normals facing outwards; the shader does not flip them.
    const N = this.mesh.geometry.attributes.normal;
    for (let i = 0; i < p.length; i++) if (N.getX(i) * back.x + N.getZ(i) * back.z < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
  }
  dispose() {
    this.mesh.geometry.dispose();
  }
}

/** The body goes first and the arms follow, by this many seconds. */
const LEAD = 0.02,
  TRUNK = new Set<string>(['hx', 'hy', 'hz', 'tp', 'ty', 'tr', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz']);
const eul = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
/** From yaw to the hero's right and pitch, in degrees. */
const aim = (yaw: number, pitch: number) => {
  const d = dir(yaw).multiplyScalar(Math.cos(pitch * RAD));
  d.y = Math.sin(pitch * RAD);
  return d;
};

/** The animated body of a hero, dressed in whatever is equipped. */
export class HeroModel {
  group = new THREE.Group();
  u = solidUniforms();
  body: BoneMesh;
  private cape: Cape;
  private capeMat: THREE.ShaderMaterial;
  private plume: THREE.Vector3[] = [];
  private pq: THREE.Vector3[] = [];
  pose: Pose;
  private goal: Partial<Pose> = {};
  clip: ClipName | null = null;
  clipT = 0;
  clipSpeed = 1;
  hold = false;
  private spinAcc = 0;
  private phase = 0;
  private time = Math.random() * 9;
  private flinch = 0;
  private edge = V(1, 0, 0);
  private prevTip = V();
  private sway = new THREE.Vector2();
  private swayV = new THREE.Vector2();
  private lastV = V();
  /** The speed of each channel, so a blow carries on into whatever comes next. */
  private mom = Object.fromEntries(CH.map((c) => [c, 0])) as Pose;
  /** The body trails behind its own feet when it starts, stops and turns. */
  private slow = V();
  private turn = 0;
  private lastF = NaN;
  /** Knees that give after a landing. */
  private dip = 0;
  private dipV = 0;
  private air = 0;
  tip = V();
  base = V();
  foot = [V(), V()];
  stepped = -1;
  lift = 0;
  moving = 0;
  size = 1;
  /** The left blade of a pair. */
  tip2 = V();
  base2 = V();
  /** 1 is solid, less lets the ground shine through. */
  fade = 1;
  kind: WeaponKind;
  private st: Stance;
  private build: Build;
  private rev = [false, false];
  private planted = [V(), V()];
  private step = [0, 0];
  private seen = false;
  private bored = 0;

  constructor(
    public cls: Cls,
    gear: Gear,
  ) {
    this.kind = kindOf(cls, gear.sword);
    this.st = STANCES[this.kind];
    this.build = BUILD[cls];
    this.pose = { ...this.st.idle };
    const g = buildGear(cls, gear);
    this.body = new BoneMesh(
      HERO_PARTS.map((n) => [n, g[n]] as [string, THREE.BufferGeometry]),
      this.u,
    );
    this.u.uInk.value = 0.8;
    this.capeMat = solidMat(this.u);
    this.cape = new Cape(this.capeMat);
    this.group.add(this.body.mesh, this.cape.mesh);
    this.body.mesh.matrixAutoUpdate = true;
    for (let i = 0; i < 6; i++) {
      this.plume.push(V());
      this.pq.push(V());
    }
    this.dye(gear);
  }
  private dye(g: Gear) {
    this.kind = kindOf(this.cls, g.sword);
    this.st = STANCES[this.kind];
    this.cape.dye(g.cape, { knight: 1, mage: 0.92, rogue: 0.84, archer: 0.8 }[this.cls]);
    const c = new THREE.Color(g.sword.glow),
      k = g.sword.v < 0 ? 0.16 : 0.4 + g.sword.rar * 0.35 + (g.sword.up ?? 0) * 0.05;
    this.u.uBlade.value.set(c.r * k, c.g * k, c.b * k);
  }
  dress(g: Gear) {
    this.body.dress(buildGear(this.cls, g));
    this.dye(g);
  }
  play(c: ClipName, speed = 1, hold = false) {
    this.clip = c;
    this.clipT = 0;
    this.clipSpeed = speed;
    this.spinAcc = 0;
    this.goal = {};
    this.hold = hold;
  }
  stop() {
    if (this.clip) {
      const w = (x: number) => (((x % 360) + 540) % 360) - 180;
      this.pose.spin = w(this.pose.spin);
      if (Math.abs(this.pose.spin) > 179) this.pose.spin = 0;
      this.pose.sa = w(this.pose.sa);
      this.pose.oa = w(this.pose.oa);
      this.mom.spin = 0;
    }
    this.clip = null;
  }
  hurt() {
    this.flinch = 1;
    this.u.uFlash.value = 0.55;
  }

  /** Seconds between two equal steps of the same foot at this speed. */
  stride(speed: number) {
    return (1.04 * this.build.stride * 2) / speed;
  }
  /** Advance the pose. Swings run in sub-steps so the trail stays a smooth arc at any frame rate. */
  update(dt: number, pos: THREE.Vector3, facing: number, vel: THREE.Vector3, onStep?: () => void) {
    const n = this.clip && onStep ? Math.max(1, Math.ceil(dt / 0.006)) : 1;
    for (let i = 0; i < n; i++) {
      this.tick(dt / n, pos, facing, vel);
      if (this.clip && onStep) onStep();
    }
    this.soft(dt, facing);
  }
  private tick(dt: number, pos: THREE.Vector3, facing: number, vel: THREE.Vector3) {
    this.time += dt;
    const p = this.pose,
      tgt: Pose = { ...this.st.idle },
      mage = this.cls === 'mage',
      sp = Math.hypot(vel.x, vel.z);
    this.moving += (clamp(sp / 4.4, 0, 1) - this.moving) * damp(12, dt);
    const br = Math.sin(this.time * 2.3);
    tgt.hy += br * 0.012;
    tgt.hh += br * 0.018;
    tgt.sp += Math.sin(this.time * 1.4) * (mage ? 1 : 3);
    tgt.lh += br * 0.012;
    const mv = this.moving,
      c = Math.cos(facing),
      s = Math.sin(facing),
      fz = vel.x * s + vel.z * c,
      fx = vel.x * c - vel.z * s,
      inv = sp > 0.1 ? 1 / sp : 0,
      dx = fx * inv,
      dz = fz * inv;
    // Weight: lean into a start, sit back in a stop, bank through a turn
    this.slow.lerp(vel, damp(6.5, dt));
    const gx = vel.x - this.slow.x,
      gz = vel.z - this.slow.z,
      push = clamp(gx * s + gz * c, -4, 4),
      side = clamp(gx * c - gz * s, -4, 4),
      df = Number.isNaN(this.lastF) ? 0 : ((((facing - this.lastF) % 6.2832) + 9.4248) % 6.2832) - 3.1416;
    this.lastF = facing;
    this.turn += (clamp(df / Math.max(dt, 1e-3), -8, 8) - this.turn) * damp(8, dt);
    const still = 1 - mv,
      free = this.clip ? 0.3 : 1;
    if (!this.clip) {
      // Nobody stands like a post: shift from foot to foot and look around
      const w = Math.sin(this.time * 0.62) + Math.sin(this.time * 0.23 + 1) * 0.6;
      tgt.hx += w * 0.02 * still;
      tgt.tr += w * 1.5 * still;
      tgt.hy -= Math.abs(w) * 0.006 * still;
      tgt.head += (Math.sin(this.time * 0.41) + Math.sin(this.time * 0.97 + 2) * 0.5) * 7 * still;
      tgt.sa += Math.sin(this.time * 0.8) * 2.5 * still;
      this.bored = mv < 0.05 ? this.bored + dt : 0;
      this.fidget(tgt);
    } else this.bored = 0;
    if (!this.clip && mv > 0.02) {
      const sw = Math.sin(this.phase * 6.283);
      tgt.tp = lerp(tgt.tp, 7 + 14 * dz + Math.cos(this.phase * 12.566) * 2.2, mv);
      tgt.tr = -10 * dx * mv;
      tgt.ty = lerp(tgt.ty, 6 + sw * 16, mv);
      tgt.head = lerp(tgt.head, -sw * 11, mv);
      const run: Partial<Pose> = {
        la: -62 + sw * 38,
        lr: 0.36,
        lh: 1.0 + sw * 0.1,
      };
      for (const ch in this.st.run) run[ch as keyof Pose] = this.st.run[ch as keyof Pose];
      for (const ch in this.st.swing) run[ch as keyof Pose] = (run[ch as keyof Pose] ?? 0) + sw * this.st.swing[ch as keyof Pose]!;
      // The lean belongs to the way it runs, not to the weapon alone
      if (run.tp !== undefined) run.tp = run.tp * dz + tgt.tp * 0.35;
      for (const ch in run) tgt[ch as keyof Pose] = lerp(tgt[ch as keyof Pose], run[ch as keyof Pose]!, mv);
    }
    let k = 15;
    if (this.clip) {
      this.clipT += dt * this.clipSpeed;
      const cl: Clip = (this.kind === 'crossbow' && CROSS[this.clip]) || CLIPS[this.clip];
      if (this.hold) this.clipT = Math.min(this.clipT, cl.dur - 0.01);
      if (this.clip === 'whirl') sample(cl, 0, this.goal);
      else {
        sample(cl, this.clipT, this.goal);
        // Hips and feet start the blow, the hand ends it
        sample(cl, Math.min(this.clipT + LEAD * this.clipSpeed, cl.dur), this.goal, TRUNK);
      }
      Object.assign(tgt, this.goal);
      k = this.clipT < 0.07 ? 34 : 95;
      if (this.clip === 'whirl') {
        this.spinAcc -= 1350 * dt;
        tgt.spin = this.spinAcc;
        k = 40;
      }
      if (this.clip === 'die') k = 20;
    }
    tgt.tp += push * 4.2 * free;
    tgt.tr -= (side * 3 + this.turn * 2 * mv) * free;
    tgt.head -= this.turn * 2.6 * free;
    const a = damp(k, dt),
      m = this.mom;
    if (Math.abs(tgt.sp - p.sp) > 500) p.sp += Math.sign(tgt.sp - p.sp) * 720;
    if (this.clip) {
      for (const ch of CH) {
        const d = (tgt[ch] - p[ch]) * a;
        p[ch] += d;
        m[ch] = dt > 0 ? d / dt : 0;
      }
    } else {
      // A soft spring: the body swings a little past its mark and settles
      const w = 12.5,
        n = Math.max(1, Math.ceil(dt / 0.02)),
        h = dt / n;
      for (let i = 0; i < n; i++)
        for (const ch of CH) {
          m[ch] += ((tgt[ch] - p[ch]) * w * w - m[ch] * 1.45 * w) * h;
          p[ch] += m[ch] * h;
        }
    }
    if (p.ly < 0) p.ly = 0;
    if (p.ry < 0) p.ry = 0;
    if (this.air > 0.25 && this.lift < 0.05) this.dipV += Math.min(4.2, 1.6 + this.air * 1.6);
    this.air = this.lift < 0.05 ? 0 : Math.max(this.air, this.lift);
    this.dipV += (-this.dip * 190 - this.dipV * 17) * Math.min(dt, 0.03);
    this.dip = clamp(this.dip + this.dipV * Math.min(dt, 0.03), -0.06, 0.24);
    this.flinch *= Math.exp(-9 * dt);
    this.u.uFlash.value *= Math.exp(-14 * dt);

    // ---- locomotion feet
    const B = this.build,
      stride = (0.62 + mv * 0.42) * B.stride,
      old = this.phase;
    this.phase = (this.phase + (sp / (stride * 2)) * dt) % 1;
    const wave = this.phase * 6.283,
      gait = this.clip && this.clip !== 'charge' ? mv * 0.4 : mv,
      bob = (0.5 - 0.5 * Math.cos(wave * 2)) * 0.052 * gait,
      swayX = Math.sin(wave) * 0.024 * gait,
      pitch = [0, 0];
    const fw =
      this.lift > 0.1
        ? 0
        : clamp(mv * 1.4, 0, 1) * (this.clip === 'dash' ? 0 : this.clip && this.clip !== 'whirl' && this.clip !== 'charge' ? 0.55 : 1);
    const ft = (side: number) => {
      const L = side < 0,
        bx = L ? p.lx : p.rx,
        by = L ? p.ly : p.ry,
        bz = (L ? p.lz : p.rz) * (mage ? 0.6 : 1),
        f = (this.phase + (L ? 0 : 0.5)) % 1;
      let u,
        h = 0;
      if (f < 0.5) u = 0.5 - f * 2;
      else {
        const w = (f - 0.5) * 2;
        u = -0.5 + w * w * (3 - 2 * w);
        h = Math.sin(w ** 0.72 * Math.PI) * (0.22 + 0.1 * Math.max(0, dz) * mv);
      }
      // Heel first, then flat, then off the toes
      const S = (q: number) => {
          q = clamp(q, 0, 1);
          return q * q * (3 - 2 * q);
        },
        roll =
          f < 0.5
            ? -0.38 * (1 - S(f * 7)) + 0.7 * S((f - 0.3) * 5)
            : lerp(0.7, 1.05, S((f - 0.5) * 6)) * (1 - S((f - 0.62) * 4)) - 0.38 * S((f - 0.72) * 3.6);
      pitch[L ? 0 : 1] = roll * fw * (0.35 + 0.65 * Math.max(0, dz)) * mv;
      // +X is the hero's left
      const X = -bx,
        wx = -side * 0.12 + dx * u * stride,
        wz = dz * u * stride;
      // A foot that has to move does so in a step, never in a slide
      const i = L ? 0 : 1,
        at = this.planted[i],
        go = this.seen && dt > 0 ? Math.hypot(X - at.x, bz - at.z) / dt : 0;
      at.set(X, 0, bz);
      this.step[i] += (clamp(go * 0.075 - 0.02, 0, 0.13) - this.step[i]) * damp(26, dt);
      return V(lerp(X, wx, fw), lerp(by + this.step[i], h, fw), lerp(bz, wz, fw));
    };
    const fL = ft(-1),
      fR = ft(1);
    this.seen = true;
    if (mv > 0.3 && fw > 0.3 && Math.floor(old * 2) !== Math.floor(this.phase * 2)) this.stepped = this.phase < 0.5 ? 0 : 1;

    // ---- robe and tabard lag behind the body
    const ax = clamp((vel.x - this.lastV.x) * 0.02, -0.3, 0.3),
      az = clamp((vel.z - this.lastV.z) * 0.02, -0.3, 0.3);
    this.lastV.copy(vel);
    const lx = ax * c - az * s,
      lz = ax * s + az * c;
    this.swayV.x += (-this.sway.x * 90 - this.swayV.x * 9 - fx * 2.2) * dt - lx * 6;
    this.swayV.y += (-this.sway.y * 90 - this.swayV.y * 9 - fz * 2.2) * dt - lz * 6;
    this.sway.addScaledVector(this.swayV, dt);

    // ---- body chain in character space
    const root = this.body.mesh;
    root.position.set(pos.x, pos.y + this.lift, pos.z);
    root.rotation.set(0, facing - p.spin * RAD, 0);
    root.scale.setScalar(this.size * B.size);
    root.updateMatrixWorld();
    const lead = clamp(m.ty * 0.014, -16, 16) * (this.clip ? 1 : 0.4),
      hip = V(-p.hx + swayX, p.hy - bob - this.flinch * 0.05 - this.dip, p.hz - this.flinch * 0.06),
      hq = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(
          p.tp * 0.22 * RAD,
          // The hips go before the shoulders in a blow, and against them in a run
          (-(p.ty + lead) * 0.42 + Math.sin(wave) * 13 * gait) * RAD,
          (p.roll - Math.sin(wave) * 4.5 * gait) * RAD,
          'YXZ',
        ),
      );
    const skirt = mage
      ? new THREE.Quaternion().setFromEuler(
          new THREE.Euler(
            clamp(-this.sway.y * 1.3 - p.tp * 0.1 * RAD, -0.4, 0.4),
            -p.ty * 0.42 * RAD,
            clamp(this.sway.x * 1.3, -0.4, 0.4),
            'YXZ',
          ),
        )
      : hq;
    const tq = new THREE.Quaternion().setFromEuler(
        new THREE.Euler((p.tp - this.flinch * 22 + this.dip * 95) * RAD, -p.ty * RAD, (p.tr + p.roll) * RAD, 'YXZ'),
      ),
      chest = (x: number, y: number, z: number) =>
        V(x, y, z)
          .applyQuaternion(tq)
          .add(hip)
          .add(V(0, 0.07, 0));
    const [bx, by, bz] = B.trunk,
      one = V(1, 1, 1),
      set = (n: string, at: THREE.Vector3, q: THREE.Quaternion, z = one) => this.body.mats[this.body.index[n]].compose(at, q, z);
    set('hips', hip, skirt, V(bx, by, bz));
    // The chest fills and empties, faster when there has been running
    this.body.mats[this.body.index.torso].compose(
      chest(0, 0, 0),
      tq,
      V(bx * (1 + br * 0.007), by * (1 + br * 0.004), bz * (1 + br * (0.014 + mv * 0.01))),
    );
    set(
      'head',
      chest(0, 0.55, 0.01),
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler((p.tp * 0.35 - this.flinch * 25 + this.dip * 60) * RAD, (-p.ty * 0.5 - p.head) * RAD, p.tr * 0.5 * RAD, 'YXZ'),
      ),
      // Heads and hands are a little larger than life, since they say the most from far away
      V(1.07, 1.07, 1.07),
    );
    const w = B.w,
      sR = chest(-w, 0.4, 0),
      sL = chest(w, 0.4, 0);

    // ---- weapon and hands
    const dy = hip.y - 0.86,
      K = this.kind,
      grip = clamp(p.grip, 0, 1),
      place = (a: number, r: number, h: number) =>
        dir(a)
          .multiplyScalar(r)
          .add(V(hip.x, h + dy, hip.z)),
      hR = place(p.ha, p.hr, p.hh),
      hL = place(p.la, p.lr, p.lh),
      bd = aim(p.sa, p.sp),
      od = aim(p.oa, p.op),
      bow = K === 'bow',
      pair = K === 'dagger' || K === 'claw',
      out = V(-0.7, -0.7, -0.5),
      outL = V(0.7, -0.7, -0.5);
    // Raised hands swing the elbows out, and a drawn string lifts them behind the ear
    out.y += clamp((hR.y - sR.y) * 1.6, 0, 0.8);
    outL.y += clamp((hL.y - sL.y) * 1.6, 0, 0.8);
    this.reach(sR, hR, 0.59);
    if (!bow) hL.lerp(hR.clone().addScaledVector(bd, this.st.second), pair ? 0 : grip);
    this.reach(sL, hL, 0.59);
    outL.applyQuaternion(tq);
    const fL2 = this.arm('L', sL, hL, outL);
    let nock = hR,
      bz2 = V(0, 0, 1);
    if (bow) {
      bz2 = this.knuckle(od, fL2);
      nock = hL.clone().addScaledVector(bz2, -0.12 - grip * grip * p.dr * 0.52);
      hR.lerp(nock, grip);
      this.reach(sR, hR, 0.59);
      out.lerp(V(-0.75, 0.05 + p.dr * 0.35, -1), grip);
    }
    const fR2 = this.arm('R', sR, hR, out.applyQuaternion(tq)),
      lift = (n: string, a: THREE.Vector3, side: number) => {
        // The plate rides up with the arm under it
        const m = this.body.mats[this.body.index['ua' + n]].elements,
          up = clamp(Math.acos(clamp(m[5], -1, 1)) - 0.35, 0, 1.7);
        set(
          'p' + n,
          a.clone().add(V(0, 0.035 + up * 0.012, 0)),
          tq.clone().multiply(eul(0, 0, side * (0.28 - up * 0.3))),
          V(B.shoulder, B.shoulder, B.shoulder),
        );
      };
    lift('R', sR, 1);
    lift('L', sL, -1);
    // The edge leads in a swing and lines up with the knuckles at rest, as in a real fist
    const rest = this.knuckle(bd, fR2),
      tipL = hR.clone().addScaledVector(bd, 1.2),
      vt = tipL.clone().sub(this.prevTip);
    this.prevTip.copy(tipL);
    vt.addScaledVector(bd, -vt.dot(bd));
    if (vt.length() > dt * 3.5) this.edge.lerp(vt.normalize().multiplyScalar(vt.dot(this.edge) < 0 ? -1 : 1), damp(40, dt));
    else this.edge.lerp(rest, damp(9, dt));
    const ex = this.edge.clone().addScaledVector(bd, -this.edge.dot(bd));
    if (ex.lengthSq() < 1e-4) ex.copy(rest);
    ex.normalize();
    const basis = (x: THREE.Vector3, y: THREE.Vector3) =>
        new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))),
      fist = (y: THREE.Vector3, f: THREE.Vector3, i: number) => {
        // A blade that points back along the arm sits in a reversed grip
        const d = y.dot(f);
        if (d < -0.45) this.rev[i] = true;
        else if (d > -0.2) this.rev[i] = false;
        const u = this.rev[i] ? y.clone().negate() : y,
          z = this.knuckle(u, f);
        return basis(u.clone().cross(z), u);
      },
      // An empty hand hangs with the thumb forward
      loose = (f: THREE.Vector3, sd: number) =>
        fist(
          V(sd * -0.25, 0.35, 1)
            .applyQuaternion(tq)
            .addScaledVector(f, -f.dot(V(0, 0.35, 1)))
            .normalize(),
          f,
          1,
        );
    const thin = V(B.limb, B.limb, B.limb).lerp(one, 0.35).multiplyScalar(1.1);
    if (bow) {
      const x = od.clone().cross(bz2),
        q = basis(x, od);
      set('sword', hL, q);
      set('hL', hL, q, thin);
      set('hR', hR, grip > 0.4 ? q : loose(fR2, -1), thin);
      set('off', hL.clone().addScaledVector(bz2, -0.12), q, V(1, 1, Math.max(0.004, grip * grip * p.dr * 0.52)));
      const from = grip > 0.4 ? nock : hR,
        ad = hL.clone().addScaledVector(bz2, 0.02).sub(from).normalize();
      if (ad.lengthSq() < 0.5) ad.copy(bz2);
      set('arrow', from, basis(this.knuckle(ad, od), ad), p.nk > 0.5 ? one : V(0, 0, 0));
      root.localToWorld(this.tip.copy(hL).addScaledVector(bz2, this.st.len));
      root.localToWorld(this.base.copy(hL));
    } else {
      const flat = K === 'crossbow',
        side = flat ? V(-1, 0, 0).applyQuaternion(tq) : ex,
        sq = flat ? basis(this.knuckle(bd, side), bd) : basis(ex, bd),
        slide = K === 'axe' || K === 'hammer' ? 0.2 : 0,
        claw = K === 'claw';
      set('sword', hR.clone().addScaledVector(bd, -slide), sq);
      set('hR', hR, claw ? basis(ex, ex.clone().cross(bd).negate()) : fist(bd, fR2, 0), thin);
      if (pair) {
        const oz = this.knuckle(od, fL2);
        set('off', hL, basis(oz, od));
        set('hL', hL, claw ? basis(oz, oz.clone().cross(od).negate()) : fist(od, fL2, 1), thin);
      } else {
        set('off', hL, tq, V(0, 0, 0));
        set('hL', hL, grip > 0.5 ? fist(bd, fL2, 1) : loose(fL2, 1), thin);
      }
      set('arrow', hR.clone().addScaledVector(bd, 0.08), sq, flat && p.nk > 0.5 ? one : V(0, 0, 0));
      const L = this.st.len - slide;
      root.localToWorld(this.tip.copy(hR).addScaledVector(bd, L));
      root.localToWorld(this.base.copy(hR).addScaledVector(bd, Math.min(0.42, L * 0.3)));
      root.localToWorld(this.tip2.copy(hL).addScaledVector(pair ? od : bd, pair ? L : 0));
      root.localToWorld(this.base2.copy(hL).addScaledVector(pair ? od : bd, pair ? L * 0.3 : 0));
    }

    // ---- legs
    const legs: ['L' | 'R', THREE.Vector3, number][] = [
      ['L', fL, 1],
      ['R', fR, -1],
    ];
    legs.forEach(([k2, f, sd], i) => {
      const h = V(sd * B.hipW, -0.06, 0)
          .applyQuaternion(hq)
          .add(hip),
        an = f.clone(),
        wp = root.localToWorld(f.clone()),
        gy = this.lift > 0.05 ? 0 : heightAt(wp.x, wp.z) - pos.y;
      an.y += 0.09 + clamp(gy, -0.4, 0.4);
      // A leg stretched too far comes up on its toes
      const far = clamp((an.distanceTo(h) - 0.815) * 5.5, 0, 0.95) * (this.lift > 0.05 ? 0 : 1),
        up = Math.max(pitch[i], far);
      an.y += Math.max(0, up) * 0.085;
      an.z += far * 0.05;
      this.reach(h, an, 0.83);
      const toe = sd * 0.16 - (sd < 0 ? clamp(p.ty, -10, 60) : clamp(p.ty, -60, 10)) * RAD * 0.55 * (1 - fw);
      this.limb('th' + k2, 'sh' + k2, h, an, 0.42, 0.42, V(sd * 0.18 + toe * 0.7, 0, 1), B.limb);
      set(
        'ft' + k2,
        an.clone().add(V(0, -0.09 - Math.max(0, up) * 0.02, 0)),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(clamp(up + (1 - fw) * clamp(f.y * 2.2, 0, 0.8), -0.5, 1.1), toe, 0, 'YXZ')),
        V(B.foot, B.foot, B.foot),
      );
      this.foot[i].copy(wp);
    });
  }
  /** Something to do with the hands after a while without orders. */
  private fidget(p: Pose) {
    const t = (this.bored % 11) - 7.4,
      S = (a: number, b: number) => {
        const q = clamp((t - a) / (b - a), 0, 1);
        return q * q * (3 - 2 * q);
      },
      on = S(0, 0.5) * (1 - S(2.7, 3.4));
    if (on <= 0) return;
    const to = (q: Partial<Pose>) => {
      for (const c in q) p[c as keyof Pose] = lerp(p[c as keyof Pose], q[c as keyof Pose]!, on);
    };
    if (this.kind === 'sword')
      to({
        ty: 6,
        head: 16,
        ha: 42,
        hr: 0.36,
        hh: 1.1,
        sa: 150,
        sp: 48,
        la: -78,
        lr: 0.29,
        lh: 0.92,
      });
    else if (this.kind === 'dagger') {
      // tossed, turned once in the air and caught
      to({ ha: 30, hr: 0.44, hh: 1.12, sp: 60, head: -26 });
      p.sp += 360 * (S(0.9, 1.35) + S(1.75, 2.2));
      p.hh += Math.sin(S(0.9, 1.35) * 3.14) * 0.1 + Math.sin(S(1.75, 2.2) * 3.14) * 0.1;
      if (t > 2.6) p.sp -= 720;
    } else if (this.kind === 'bow')
      to({
        ty: 58,
        la: -6,
        lr: 0.62,
        lh: 1.24,
        oa: 88,
        op: 70,
        dr: 0.45 * S(0.8, 1.6),
        head: -30,
      });
    else if (this.kind === 'staff') {
      to({ head: 12, la: -30, lh: 1.24, lr: 0.4 });
      p.hh += (Math.sin(S(0.7, 1.1) * 3.14) + Math.sin(S(1.4, 1.8) * 3.14)) * 0.1;
    } else to({ ty: 2, tp: -3, head: 14, la: -60, lr: 0.34, lh: 1.16 });
  }
  private reach(a: THREE.Vector3, b: THREE.Vector3, max: number) {
    const d = b.clone().sub(a),
      l = d.length();
    if (l > max * 0.995) b.copy(a).addScaledVector(d, (max * 0.995) / l);
  }
  private limb(
    n1: string,
    n2: string,
    a: THREE.Vector3,
    b: THREE.Vector3,
    l1: number,
    l2: number,
    pole: THREE.Vector3,
    th = 1,
  ): THREE.Vector3 {
    const d = b.clone().sub(a),
      L = clamp(d.length(), 0.05, l1 + l2 - 0.001);
    d.normalize();
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
      h = Math.sqrt(Math.max(0, l1 * l1 - x * x)),
      pp = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(),
      j = a.clone().addScaledVector(d, x).addScaledVector(pp, h);
    const al = (n: string, u: THREE.Vector3, v: THREE.Vector3) => {
      const y = u.clone().sub(v).normalize(),
        z = pp.clone().addScaledVector(y, -pp.dot(y));
      if (z.lengthSq() < 1e-5) z.set(0, 0, 1);
      z.normalize();
      this.body.mats[this.body.index[n]].makeBasis(y.clone().cross(z).multiplyScalar(th), y, z.multiplyScalar(th)).setPosition(u);
    };
    al(n1, a, j);
    al(n2, j, b);
    return j;
  }
  /** The part of f that stands square to y: where the back of the hand points when it holds something along y. */
  private knuckle(y: THREE.Vector3, f: THREE.Vector3) {
    const z = f.clone().addScaledVector(y, -f.dot(y));
    if (z.lengthSq() < 0.02) z.set(0.1, 1, 0.1).addScaledVector(y, -y.y - 0.1 * (y.x + y.z));
    return z.normalize();
  }
  /** Shoulder to fist. The wrist stops short, so that the weapon lies in the palm. Returns the way the forearm points. */
  private arm(n: 'L' | 'R', a: THREE.Vector3, h: THREE.Vector3, pole: THREE.Vector3) {
    const t = this.build.limb,
      j = this.limb('ua' + n, 'fa' + n, a, h, 0.28, 0.27, pole, t),
      f = h.clone().sub(j).normalize();
    this.limb('ua' + n, 'fa' + n, a, h.clone().addScaledVector(f, -0.045), 0.28, 0.27, pole, t);
    return f;
  }
  private soft(dt: number, facing: number) {
    const M = this.body.mesh.matrixWorld,
      w = (n: string, x: number, y: number, z: number) => V(x, y, z).applyMatrix4(this.body.mats[this.body.index[n]]).applyMatrix4(M),
      f = facing - this.pose.spin * RAD - this.pose.ty * RAD * 0.8,
      back = V(-Math.sin(f), 0, -Math.cos(f)),
      k = this.cls === 'mage' ? 0.16 : 0.2;
    const see = this.fade < 0.99;
    if (see !== this.body.mat.transparent) {
      veil(this.body.mat, see);
      veil(this.capeMat, see);
    }
    this.u.uFx.value.w = see ? 1 - this.fade : 0;
    if (this.cape.mesh.visible)
      this.cape.step(dt, w('torso', k, 0.46, -0.13), w('torso', -k, 0.46, -0.13), back, w('hips', 0, 0, 0), this.time);
    const root = w('head', 0, 0.37, -0.02),
      d = V(),
      n = Math.min(5, Math.max(1, Math.ceil(dt / 0.012))),
      h = Math.min(dt, 0.06) / n;
    for (let s = 0; s < n; s++)
      for (let i = 0; i < this.plume.length; i++) {
        const p = this.plume[i],
          q = this.pq[i];
        if (p.lengthSq() === 0 || p.distanceToSquared(root) > 4) {
          p.copy(root);
          q.copy(p);
        }
        if (!i) {
          q.copy(p);
          p.copy(root);
          continue;
        }
        d.copy(p).sub(q).multiplyScalar(0.93);
        q.copy(p);
        p.add(d);
        p.y += (3.5 - i * 3.2) * h * h;
        p.addScaledVector(back, 9 * h * h);
        p.x += Math.sin(this.time * 6 + i) * 2 * h * h;
        d.copy(p).sub(this.plume[i - 1]);
        const l = d.length() || 1;
        p.copy(this.plume[i - 1]).addScaledVector(d, 0.082 / l);
      }
    const iv = M.clone().invert();
    this.plume.forEach((p, i) => this.body.mats[this.body.index['pl' + i]].makeRotationY(f).setPosition(p).premultiply(iv));
  }
  dispose() {
    this.body.dispose();
    this.cape.dispose();
    this.capeMat.dispose();
    this.group.removeFromParent();
  }
}

/** Translucent afterimages left behind by a dash. */
export class Ghosts {
  group = new THREE.Group();
  private pool: {
    m: THREE.Mesh;
    mat: THREE.ShaderMaterial;
    b: THREE.Matrix4[];
    t: number;
  }[] = [];
  private i = 0;
  constructor(
    private h: HeroModel,
    col: THREE.Color,
    n = 5,
    dark = false,
  ) {
    for (let i = 0; i < n; i++) {
      const b = h.body.mats.map(() => new THREE.Matrix4()),
        mat = ghostMat(b, col),
        m = new THREE.Mesh(h.body.mesh.geometry, mat);
      mat.uniforms.uDark.value = dark ? 1 : 0;
      m.matrixAutoUpdate = false;
      m.layers.set(LAYER.FX);
      m.visible = false;
      m.frustumCulled = false;
      this.group.add(m);
      this.pool.push({ m, mat, b, t: 0 });
    }
  }
  snap() {
    const g = this.pool[this.i++ % this.pool.length];
    g.t = 0.32;
    g.m.geometry = this.h.body.mesh.geometry;
    g.m.matrix.copy(this.h.body.mesh.matrixWorld);
    this.h.body.mats.forEach((m, i) => g.b[i].copy(m));
    g.m.visible = true;
  }
  update(dt: number) {
    for (const g of this.pool) {
      if (g.t <= 0) continue;
      g.t -= dt;
      g.mat.uniforms.uA.value = Math.max(0, g.t / 0.32) * 0.8;
      if (g.t <= 0) g.m.visible = false;
    }
  }
  dispose() {
    this.pool.forEach((g) => g.mat.dispose());
    this.group.removeFromParent();
  }
}
