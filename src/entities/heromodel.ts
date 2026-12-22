import * as THREE from 'three';
import { LAYER } from '../engine/globals';
import { ghostMat, solidMat, solidUniforms } from '../engine/materials';
import { BoneMesh } from '../engine/rig';
import { clamp, damp, lerp } from '../engine/util';
import { castAndReflect } from '../world/kit';
import { heightAt } from '../world/terrain';
import { CH, CLIPS, IDLE, IDLE_M, sample, type ClipName, type Pose } from './anim';
import { buildGear, capeStyle, HERO_PARTS, type Cls, type Gear, type Look } from './gear';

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

/** The animated body of a knight or a mage, dressed in whatever is equipped. */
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
  private len: number;
  private idle: Pose;

  constructor(
    public cls: Cls,
    gear: Gear,
  ) {
    this.len = cls === 'mage' ? 0.78 : 1.24;
    this.idle = cls === 'mage' ? IDLE_M : IDLE;
    this.pose = { ...this.idle };
    const g = buildGear(cls, gear);
    this.body = new BoneMesh(
      HERO_PARTS.map((n) => [n, g[n]] as [string, THREE.BufferGeometry]),
      this.u,
    );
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
    this.cape.dye(g.cape, this.cls === 'mage' ? 0.92 : 1);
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
      this.mom.spin = 0;
    }
    this.clip = null;
  }
  hurt() {
    this.flinch = 1;
    this.u.uFlash.value = 0.55;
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
      tgt: Pose = { ...this.idle },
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
    }
    if (!this.clip && mv > 0.02) {
      const sw = Math.sin(this.phase * 6.283);
      tgt.tp = lerp(tgt.tp, 7 + 14 * dz + Math.cos(this.phase * 12.566) * 2.2, mv);
      tgt.tr = -10 * dx * mv;
      tgt.ty = lerp(tgt.ty, 6 + sw * 16, mv);
      tgt.head = lerp(tgt.head, -sw * 11, mv);
      if (mage) {
        tgt.ha = lerp(tgt.ha, 84 - sw * 12, mv);
        tgt.hr = lerp(tgt.hr, 0.42, mv);
        tgt.hh = lerp(tgt.hh, 0.98 + Math.abs(sw) * 0.04, mv);
        tgt.sa = lerp(tgt.sa, 24, mv);
        tgt.sp = lerp(tgt.sp, 40 + sw * 5, mv);
      } else {
        tgt.ha = lerp(tgt.ha, 92 - sw * 20, mv);
        tgt.hr = lerp(tgt.hr, 0.42, mv);
        tgt.hh = lerp(tgt.hh, 0.92 + Math.abs(sw) * 0.05, mv);
        tgt.sa = lerp(tgt.sa, 142, mv);
        tgt.sp = lerp(tgt.sp, 8 + sw * 5, mv);
      }
      tgt.la = lerp(tgt.la, -62 + sw * 38, mv);
      tgt.lr = lerp(tgt.lr, 0.36, mv);
      tgt.lh = lerp(tgt.lh, 1.0 + sw * 0.1, mv);
    }
    let k = 15;
    if (this.clip) {
      this.clipT += dt * this.clipSpeed;
      const cl = CLIPS[this.clip];
      if (this.hold) this.clipT = Math.min(this.clipT, cl.dur - 0.01);
      sample(cl, this.clip === 'whirl' ? 0 : this.clipT, this.goal);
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
    const stride = (0.62 + mv * 0.42) * (mage ? 0.8 : 1),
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
      return V(lerp(X, wx, fw), lerp(by, h, fw), lerp(bz, wz, fw));
    };
    const fL = ft(-1),
      fR = ft(1);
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
    root.scale.setScalar(this.size);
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
    const one = V(1, 1, 1),
      set = (n: string, at: THREE.Vector3, q: THREE.Quaternion) => this.body.mats[this.body.index[n]].compose(at, q, one);
    set('hips', hip, skirt);
    // The chest fills and empties, faster when there has been running
    this.body.mats[this.body.index.torso].compose(chest(0, 0, 0), tq, V(1 + br * 0.007, 1 + br * 0.004, 1 + br * (0.014 + mv * 0.01)));
    set(
      'head',
      chest(0, 0.55, 0.01),
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler((p.tp * 0.35 - this.flinch * 25 + this.dip * 60) * RAD, (-p.ty * 0.5 - p.head) * RAD, p.tr * 0.5 * RAD, 'YXZ'),
      ),
    );
    const w = mage ? 0.235 : 0.275,
      sR = chest(-w, 0.4, 0),
      sL = chest(w, 0.4, 0),
      tilt = (z: number) => tq.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, z)));
    set('pR', sR.clone().add(V(0, 0.035, 0)), tilt(0.28));
    set('pL', sL.clone().add(V(0, 0.035, 0)), tilt(-0.28));

    // ---- weapon and hands
    const dy = hip.y - 0.86,
      hR = dir(p.ha)
        .multiplyScalar(p.hr)
        .add(V(hip.x, p.hh + dy, hip.z)),
      e = p.sp * RAD,
      bd = dir(p.sa).multiplyScalar(Math.cos(e));
    bd.y = Math.sin(e);
    this.reach(sR, hR, 0.55);
    const lFree = dir(p.la)
        .multiplyScalar(p.lr)
        .add(V(hip.x, p.lh + dy, hip.z)),
      hL = lFree.lerp(hR.clone().addScaledVector(bd, mage ? -0.24 : -0.13), clamp(p.grip, 0, 1));
    this.reach(sL, hL, 0.55);
    this.limb('uaR', 'faR', sR, hR, 0.28, 0.27, V(-0.7, -0.7, -0.5).applyQuaternion(tq));
    this.limb('uaL', 'faL', sL, hL, 0.28, 0.27, V(0.7, -0.7, -0.5).applyQuaternion(tq));
    const tipL = hR.clone().addScaledVector(bd, 1.2),
      vt = tipL.clone().sub(this.prevTip);
    this.prevTip.copy(tipL);
    vt.addScaledVector(bd, -vt.dot(bd));
    if (vt.length() > dt * 3.5) this.edge.lerp(vt.normalize().multiplyScalar(vt.dot(this.edge) < 0 ? -1 : 1), damp(40, dt));
    const ex = this.edge.clone().addScaledVector(bd, -this.edge.dot(bd));
    if (ex.lengthSq() < 1e-4) ex.set(1, 0, 0).addScaledVector(bd, -bd.x);
    ex.normalize();
    const sq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, bd, ex.clone().cross(bd)));
    set('sword', hR, sq);
    set('hR', hR, sq);
    set('hL', hL, p.grip > 0.5 ? sq : tq);
    root.localToWorld(this.tip.copy(hR).addScaledVector(bd, this.len));
    root.localToWorld(this.base.copy(hR).addScaledVector(bd, 0.42));

    // ---- legs
    const legs: ['L' | 'R', THREE.Vector3, number][] = [
      ['L', fL, 1],
      ['R', fR, -1],
    ];
    legs.forEach(([k2, f, sd], i) => {
      const h = V(sd * 0.105, -0.06, 0)
          .applyQuaternion(hq)
          .add(hip),
        an = f.clone(),
        wp = root.localToWorld(f.clone()),
        gy = this.lift > 0.05 ? 0 : heightAt(wp.x, wp.z) - pos.y;
      const up = pitch[i];
      an.y += 0.09 + clamp(gy, -0.4, 0.4) + Math.max(0, up) * 0.085;
      this.reach(h, an, 0.83);
      this.limb('th' + k2, 'sh' + k2, h, an, 0.42, 0.42, V(sd * 0.18, 0, 1));
      set(
        'ft' + k2,
        an.clone().add(V(0, -0.09 - Math.max(0, up) * 0.02, 0)),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(clamp(up + (1 - fw) * clamp(f.y * 2.2, 0, 0.8), -0.5, 1.1), sd * 0.16, 0)),
      );
      this.foot[i].copy(wp);
    });
  }
  private reach(a: THREE.Vector3, b: THREE.Vector3, max: number) {
    const d = b.clone().sub(a),
      l = d.length();
    if (l > max * 0.995) b.copy(a).addScaledVector(d, (max * 0.995) / l);
  }
  private limb(n1: string, n2: string, a: THREE.Vector3, b: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) {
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
      this.body.mats[this.body.index[n]].makeBasis(y.clone().cross(z), y, z).setPosition(u);
    };
    al(n1, a, j);
    al(n2, j, b);
  }
  private soft(dt: number, facing: number) {
    const M = this.body.mesh.matrixWorld,
      w = (n: string, x: number, y: number, z: number) => V(x, y, z).applyMatrix4(this.body.mats[this.body.index[n]]).applyMatrix4(M),
      f = facing - this.pose.spin * RAD - this.pose.ty * RAD * 0.8,
      back = V(-Math.sin(f), 0, -Math.cos(f)),
      k = this.cls === 'mage' ? 0.16 : 0.2;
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
  private pool: { m: THREE.Mesh; mat: THREE.ShaderMaterial; b: THREE.Matrix4[]; t: number }[] = [];
  private i = 0;
  constructor(
    private h: HeroModel,
    col: THREE.Color,
    n = 5,
  ) {
    for (let i = 0; i < n; i++) {
      const b = h.body.mats.map(() => new THREE.Matrix4()),
        mat = ghostMat(b, col),
        m = new THREE.Mesh(h.body.mesh.geometry, mat);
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
