import * as THREE from 'three';
import { G, LAYER } from '../engine/globals';
import { depthMat, solidMat, solidUniforms } from '../engine/materials';
import { clamp, damp, lerp, merge, part, PAT } from '../engine/util';
import { heightAt } from '../world/terrain';
import { CH, CLIPS, IDLE, sample, type ClipName, type Pose } from './anim';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RAD = Math.PI / 180;
const ST = '#b9c6d6', SD = '#6f7f95', DK = '#2a313d', LE = '#5a3823', RED = '#b8202e', REDD = '#7c1422';
const M = { metal: 1 }, T = { metal: 1, pat: PAT.TRIM };
const cyl = (a: number, b: number, h: number, n = 10) => new THREE.CylinderGeometry(a, b, h, n, 1);
const sph = (r: number, w = 12, h = 8, t0 = 0, t1 = Math.PI) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, t0, t1);
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
/** Direction for an angle measured to the right of forward (+Z). */
const dir = (deg: number, out = V()) => out.set(-Math.sin(deg * RAD), 0, Math.cos(deg * RAD));

function shapes() {
  const lathe = (p: [number, number][], n = 12) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);
  return {
    hips: merge([
      part(lathe([[0.17, 0.08], [0.2, 0.02], [0.24, -0.08], [0.27, -0.2]]).scale(1.05, 1, 0.85), SD, M), part(lathe([[0.275, -0.19], [0.285, -0.225], [0.27, -0.23]]).scale(1.05, 1, 0.85), '#ffffff', T),
      part(cyl(0.19, 0.2, 0.09, 12).scale(1.06, 1, 0.86).translate(0, 0.05, 0), LE), part(box(0.1, 0.1, 0.05).translate(0, 0.05, 0.17), '#ffffff', T),
      part(box(0.2, 0.36, 0.025).rotateX(-0.12).translate(0, -0.16, 0.235), RED, { pat: PAT.CLOTH }), part(box(0.2, 0.03, 0.03).rotateX(-0.12).translate(0, -0.335, 0.257), '#ffffff', T), part(box(0.2, 0.32, 0.025).rotateX(0.14).translate(0, -0.14, -0.23), REDD)]),
    torso: merge([
      part(lathe([[0.17, 0.0], [0.2, 0.1], [0.255, 0.24], [0.27, 0.36], [0.22, 0.47], [0.1, 0.53]], 14).scale(1, 1, 0.8), ST, M),
      part(box(0.045, 0.34, 0.03).rotateX(0.06).translate(0, 0.24, 0.205), '#ffffff', T), part(new THREE.TorusGeometry(0.115, 0.032, 5, 12).rotateX(Math.PI / 2).translate(0, 0.51, 0), '#ffffff', T),
      part(new THREE.OctahedronGeometry(0.06).scale(1, 1.2, 0.6).translate(0, 0.36, 0.235), '#54d6ff', { emis: 1.3 }),
      part(cyl(0.2, 0.18, 0.06, 12).scale(1, 1, 0.82).translate(0, 0.03, 0), DK)]),
    head: merge([
      part(sph(0.175, 14, 9).scale(0.95, 1.12, 1.04).translate(0, 0.15, 0), ST, M), part(cyl(0.165, 0.135, 0.17, 12).translate(0, 0.05, 0.005), SD, M),
      part(box(0.2, 0.034, 0.08).translate(0, 0.145, 0.145), '#06080c'), part(box(0.055, 0.022, 0.03).translate(-0.05, 0.145, 0.185), '#7fe6ff', { emis: 1.6 }), part(box(0.055, 0.022, 0.03).translate(0.05, 0.145, 0.185), '#7fe6ff', { emis: 1.6 }),
      part(box(0.034, 0.2, 0.05).translate(0, 0.08, 0.17), '#ffffff', T), part(new THREE.TorusGeometry(0.176, 0.016, 4, 16).rotateX(Math.PI / 2).translate(0, 0.19, 0), '#ffffff', T), part(box(0.03, 0.08, 0.3).translate(0, 0.33, -0.02), '#ffffff', T)]),
    pauldron: merge([part(sph(0.165, 12, 6, 0, 1.75).scale(1.08, 0.95, 1.08), ST, M), part(new THREE.TorusGeometry(0.172, 0.018, 4, 14).rotateX(Math.PI / 2).translate(0, -0.02, 0), '#ffffff', T), part(sph(0.14, 10, 5, 0.9, 1.1).scale(1, 1, 1).translate(0, -0.08, 0), SD, M)]),
    upArm: part(cyl(0.07, 0.062, 0.3, 8).translate(0, -0.14, 0), DK),
    foreArm: merge([part(cyl(0.066, 0.082, 0.24, 9).translate(0, -0.15, 0), ST, M), part(sph(0.078, 8, 6), SD, M), part(cyl(0.092, 0.08, 0.05, 9).translate(0, -0.045, 0), '#ffffff', T)]),
    hand: part(box(0.11, 0.12, 0.12), DK),
    thigh: merge([part(cyl(0.1, 0.082, 0.42, 9).translate(0, -0.2, 0), DK), part(cyl(0.112, 0.094, 0.24, 9).translate(0, -0.18, 0.012), SD, M)]),
    shin: merge([part(cyl(0.082, 0.07, 0.38, 9).translate(0, -0.2, 0), ST, M), part(sph(0.092, 9, 6).scale(1, 1.05, 1.1).translate(0, 0, 0.015), '#ffffff', T)]),
    foot: merge([part(box(0.135, 0.1, 0.29).translate(0, 0.05, 0.05), SD, M), part(box(0.12, 0.07, 0.1).translate(0, 0.045, 0.2), ST, M), part(box(0.14, 0.03, 0.31).translate(0, 0.012, 0.05), '#15181f')]),
    sword: (() => { const L = 1.12, w = 0.062, d = 0.02; const s = new THREE.Shape([new THREE.Vector2(-w, 0), new THREE.Vector2(w, 0), new THREE.Vector2(w * 0.8, L * 0.86), new THREE.Vector2(0, L), new THREE.Vector2(-w * 0.8, L * 0.86)]);
      return merge([part(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0.1, -d / 2), '#e4edf7', { metal: 0.85, pat: PAT.NONE }), part(box(0.03, L * 0.72, 0.032).translate(0, 0.12 + L * 0.36, 0), '#cfe8ff', { pat: PAT.BLADE }),
        part(box(0.32, 0.055, 0.07).translate(0, 0.08, 0), '#ffffff', T), part(sph(0.036, 6, 5).translate(-0.17, 0.08, 0), '#ffffff', T), part(sph(0.036, 6, 5).translate(0.17, 0.08, 0), '#ffffff', T), part(cyl(0.026, 0.026, 0.24, 6).translate(0, -0.05, 0), LE), part(sph(0.05, 8, 6).translate(0, -0.18, 0), '#ffffff', T)]); })(),
  };
}

/** Small verlet cloth used for the cape. */
class Cape {
  mesh: THREE.Mesh; private W = 7; private H = 9; private p: THREE.Vector3[] = []; private q: THREE.Vector3[] = []; private rest = 0.105; private init = false; private pos: THREE.BufferAttribute;
  constructor(mat: THREE.Material) {
    const g = new THREE.PlaneGeometry(1, 1, this.W - 1, this.H - 1); const n = this.W * this.H; const col = new Float32Array(n * 3), mt = new Float32Array(n * 4); const a = new THREE.Color(RED), b = new THREE.Color(REDD), t = new THREE.Color('#d9a441');
    for (let i = 0; i < n; i++) { const y = Math.floor(i / this.W), c = y === this.H - 1 ? t : a.clone().lerp(b, y / this.H * 0.8); col.set([c.r, c.g, c.b], i * 3); this.p.push(V()); this.q.push(V()); }
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(mt, 4)); this.pos = g.attributes.position as THREE.BufferAttribute; this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false;
  }
  step(dt: number, l: THREE.Vector3, r: THREE.Vector3, back: THREE.Vector3, ctr: THREE.Vector3, time: number) {
    const { W, H, p, q } = this, d = V(), flo = heightAt(ctr.x, ctr.z) + 0.04 + Math.max(0, 0);
    if (!this.init) { for (let i = 0; i < p.length; i++) { const u = (i % W) / (W - 1), v = Math.floor(i / W); p[i].lerpVectors(l, r, u).addScaledVector(back, v * 0.03); p[i].y -= v * this.rest; q[i].copy(p[i]); } this.init = true; }
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let s = 0; s < n; s++) {
      for (let i = W; i < p.length; i++) { d.copy(p[i]).sub(q[i]).multiplyScalar(0.955); q[i].copy(p[i]); p[i].add(d); p[i].y -= 13 * h * h; const g = Math.sin(time * 3.2 + p[i].y * 5 + (i % W) * 0.5); p[i].x += (1.5 + g * 1.3) * h * h; p[i].addScaledVector(back, (1.8 + g * 1.1) * h * h); }
      for (let k = 0; k < 4; k++) {
        for (let x = 0; x < W; x++) { const u = x / (W - 1); p[x].lerpVectors(l, r, u).addScaledVector(back, Math.sin(u * 3.14) * 0.05); }
        const link = (a: number, b: number, L: number) => { d.copy(p[b]).sub(p[a]); const m = d.length() || 1e-4, f = (m - L) / m; if (a < W) p[b].addScaledVector(d, -f); else { p[a].addScaledVector(d, f * 0.5); p[b].addScaledVector(d, -f * 0.5); } };
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (y) link(i - W, i, this.rest); if (x && y) link(i - 1, i, 0.062 + y * 0.0062); }
        for (let i = W; i < p.length; i++) { const e = p[i]; d.set(e.x - ctr.x, 0, e.z - ctr.z); const m = d.dot(back), min = 0.17 + Math.floor(i / W) * 0.008; if (m < min) e.addScaledVector(back, (min - m) * 0.6); if (e.y < flo) e.y = flo; }
      }
    }
    for (let i = 0; i < p.length; i++) this.pos.setXYZ(i, p[i].x, p[i].y, p[i].z); this.pos.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
    // Keep cloth normals facing outwards; the shader does not flip them.
    const N = this.mesh.geometry.attributes.normal; for (let i = 0; i < p.length; i++) if (N.getX(i) * back.x + N.getZ(i) * back.z < 0) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
  }
}

export class Knight {
  root = new THREE.Group(); world = new THREE.Group(); u = solidUniforms(); private mat = solidMat(this.u); private m: Record<string, THREE.Mesh> = {}; private cape: Cape;
  private plume: THREE.Vector3[] = []; private pq: THREE.Vector3[] = []; private plumeM: THREE.Mesh[] = [];
  pose: Pose = { ...IDLE }; private goal: Partial<Pose> = {}; clip: ClipName | null = null; clipT = 0; clipSpeed = 1; private spinAcc = 0; whirl = 0; private phase = 0; private time = 0; private flinch = 0; private edge = V(1, 0, 0); private prevTip = V();
  tip = V(); base = V(); foot = [V(), V()]; stepped = -1; lift = 0; moving = 0;

  constructor() {
    const s = shapes(); const mk = (n: string, g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, this.mat); m.castShadow = true; m.userData.depth = depthMat; m.matrixAutoUpdate = false; m.frustumCulled = false; m.layers.set(LAYER.REFLECT); m.layers.enable(LAYER.SHADOW); this.m[n] = m; this.root.add(m); };
    mk('hips', s.hips); mk('torso', s.torso); mk('head', s.head); mk('pL', s.pauldron); mk('pR', s.pauldron); for (const k of ['L', 'R']) { mk('ua' + k, s.upArm); mk('fa' + k, s.foreArm); mk('h' + k, s.hand); mk('th' + k, s.thigh); mk('sh' + k, s.shin); mk('ft' + k, s.foot); } mk('sword', s.sword);
    this.cape = new Cape(this.mat); this.setL(this.cape.mesh); this.world.add(this.cape.mesh);
    for (let i = 0; i < 6; i++) { const g = part(sph(0.075 - i * 0.007, 7, 5).scale(0.6, 1, 1), i % 2 ? '#d8303c' : RED); const m = new THREE.Mesh(g, this.mat); this.setL(m); this.world.add(m); this.plumeM.push(m); this.plume.push(V()); this.pq.push(V()); }
  }
  private setL(m: THREE.Mesh) { m.castShadow = true; m.userData.depth = depthMat; m.layers.set(LAYER.REFLECT); m.layers.enable(LAYER.SHADOW); }
  play(c: ClipName, speed = 1) { this.clip = c; this.clipT = 0; this.clipSpeed = speed; this.spinAcc = 0; this.goal = {}; }
  stop() { if (this.clip) { this.pose.spin = ((this.pose.spin % 360) + 540) % 360 - 180; if (Math.abs(this.pose.spin) > 179) this.pose.spin = 0; this.pose.sa = ((this.pose.sa % 360) + 540) % 360 - 180; } this.clip = null; }
  hurt() { this.flinch = 1; this.u.uFlash.value = 0.55; }

  /** Advance the pose. Swings run in sub-steps so the trail stays a smooth arc at any frame rate. */
  update(dt: number, pos: THREE.Vector3, facing: number, vel: THREE.Vector3, onStep?: () => void) {
    const n = this.clip ? Math.max(1, Math.ceil(dt / 0.0045)) : 1;
    for (let i = 0; i < n; i++) { this.tick(dt / n, pos, facing, vel); if (this.clip && onStep) onStep(); }
    this.soft(dt, facing);
  }
  private tick(dt: number, pos: THREE.Vector3, facing: number, vel: THREE.Vector3) {
    this.time += dt; const p = this.pose, tgt: Pose = { ...IDLE }; const sp = Math.hypot(vel.x, vel.z); this.moving += (clamp(sp / 4.4, 0, 1) - this.moving) * damp(12, dt);
    const br = Math.sin(this.time * 2.3); tgt.hy += br * 0.012; tgt.hh += br * 0.018; tgt.sp += Math.sin(this.time * 1.4) * 3; tgt.lh += br * 0.012;
    const mv = this.moving; const c = Math.cos(facing), s = Math.sin(facing), fz = vel.x * s + vel.z * c, fx = vel.x * c - vel.z * s; const inv = sp > 0.1 ? 1 / sp : 0, dx = fx * inv, dz = fz * inv;
    if (!this.clip && mv > 0.02) { const sw = Math.sin(this.phase * 6.283); tgt.tp = lerp(tgt.tp, 7 + 15 * dz, mv); tgt.tr = -10 * dx * mv; tgt.ty = lerp(tgt.ty, 6 + sw * 13, mv); tgt.head = lerp(tgt.head, -sw * 9, mv); tgt.ha = lerp(tgt.ha, 92 - sw * 20, mv); tgt.hr = lerp(tgt.hr, 0.42, mv); tgt.hh = lerp(tgt.hh, 0.92 + Math.abs(sw) * 0.05, mv); tgt.sa = lerp(tgt.sa, 142, mv); tgt.sp = lerp(tgt.sp, 8 + sw * 5, mv); tgt.la = lerp(tgt.la, -62 + sw * 38, mv); tgt.lr = lerp(tgt.lr, 0.36, mv); tgt.lh = lerp(tgt.lh, 1.0 + sw * 0.1, mv); }
    let k = 15;
    if (this.clip) { this.clipT += dt * this.clipSpeed; const cl = CLIPS[this.clip]; sample(cl, this.clip === 'whirl' ? 0 : this.clipT, this.goal); Object.assign(tgt, this.goal); k = this.clipT < 0.07 ? 34 : 95; if (this.clip === 'whirl') { this.spinAcc -= 1350 * dt; tgt.spin = this.spinAcc; k = 40; } if (this.clip === 'die') k = 20; }
    const a = damp(k, dt); for (const ch of CH) p[ch] += (tgt[ch] - p[ch]) * a;
    this.flinch *= Math.exp(-9 * dt); this.u.uFlash.value *= Math.exp(-14 * dt);

    // ---- locomotion feet
    const stride = 0.62 + mv * 0.42; const old = this.phase; this.phase = (this.phase + (sp / (stride * 2)) * dt) % 1; const bob = Math.abs(Math.sin(this.phase * 6.283)) * 0.055 * mv;
    const fw = this.lift > 0.1 ? 0 : clamp(mv * 1.4, 0, 1) * (this.clip === 'dash' ? 0 : this.clip && this.clip !== 'whirl' ? 0.55 : 1);
    const ft = (side: number) => { const L = side < 0, bx = L ? p.lx : p.rx, by = L ? p.ly : p.ry, bz = L ? p.lz : p.rz; const f = (this.phase + (L ? 0 : 0.5)) % 1; let u, h = 0; if (f < 0.5) u = 0.5 - f * 2; else { const w = (f - 0.5) * 2; u = -0.5 + w * w * (3 - 2 * w); h = Math.sin(w * Math.PI) * 0.24; }
      // +X is the knight's left
      const X = -bx, wx = -side * 0.12 + dx * u * stride, wz = dz * u * stride; return V(lerp(X, wx, fw), lerp(by, h, fw), lerp(bz, wz, fw)); };
    const fL = ft(-1), fR = ft(1); if (mv > 0.3 && fw > 0.3) { if (Math.floor(old * 2) !== Math.floor(this.phase * 2)) this.stepped = this.phase < 0.5 ? 0 : 1; }

    // ---- body chain in character space
    this.root.position.set(pos.x, pos.y + this.lift, pos.z); this.root.rotation.set(0, facing - p.spin * RAD, 0); this.root.updateMatrixWorld();
    const hip = V(-p.hx, p.hy - bob - this.flinch * 0.05, p.hz - this.flinch * 0.06); const hq = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.tp * 0.22 * RAD, -p.ty * 0.42 * RAD, p.roll * RAD, 'YXZ'));
    const tq = new THREE.Quaternion().setFromEuler(new THREE.Euler((p.tp - this.flinch * 22) * RAD, -p.ty * RAD, (p.tr + p.roll) * RAD, 'YXZ')); const chest = (x: number, y: number, z: number) => V(x, y, z).applyQuaternion(tq).add(hip).add(V(0, 0.07, 0));
    const one = V(1, 1, 1), set = (n: string, at: THREE.Vector3, q: THREE.Quaternion) => this.m[n].matrix.compose(at, q, one);
    set('hips', hip, hq); set('torso', chest(0, 0, 0), tq); const headQ = new THREE.Quaternion().setFromEuler(new THREE.Euler((p.tp * 0.35 - this.flinch * 25) * RAD, (-p.ty * 0.5 - p.head) * RAD, p.tr * 0.5 * RAD, 'YXZ')); set('head', chest(0, 0.55, 0.01), headQ);
    const sR = chest(-0.275, 0.40, 0), sL = chest(0.275, 0.40, 0); const tilt = (z: number) => tq.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, z))); set('pR', sR.clone().add(V(0, 0.035, 0)), tilt(0.28)); set('pL', sL.clone().add(V(0, 0.035, 0)), tilt(-0.28));

    // ---- blade and hands
    const dy = hip.y - 0.86, hR = dir(p.ha).multiplyScalar(p.hr).add(V(hip.x, p.hh + dy, hip.z)); const e = p.sp * RAD, bd = dir(p.sa).multiplyScalar(Math.cos(e)); bd.y = Math.sin(e);
    this.reach(sR, hR, 0.55); const lFree = dir(p.la).multiplyScalar(p.lr).add(V(hip.x, p.lh + dy, hip.z)); const hL = lFree.lerp(hR.clone().addScaledVector(bd, -0.13), clamp(p.grip, 0, 1)); this.reach(sL, hL, 0.55);
    this.limb('uaR', 'faR', sR, hR, 0.28, 0.27, V(-0.7, -0.7, -0.5).applyQuaternion(tq)); this.limb('uaL', 'faL', sL, hL, 0.28, 0.27, V(0.7, -0.7, -0.5).applyQuaternion(tq));
    const tipL = hR.clone().addScaledVector(bd, 1.2), vt = tipL.clone().sub(this.prevTip); this.prevTip.copy(tipL); vt.addScaledVector(bd, -vt.dot(bd)); if (vt.length() > dt * 3.5) this.edge.lerp(vt.normalize().multiplyScalar(vt.dot(this.edge) < 0 ? -1 : 1), damp(40, dt)); const ex = this.edge.clone().addScaledVector(bd, -this.edge.dot(bd)); if (ex.lengthSq() < 1e-4) ex.set(1, 0, 0).addScaledVector(bd, -bd.x); ex.normalize();
    const sq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, bd, ex.clone().cross(bd))); set('sword', hR, sq); set('hR', hR, sq); set('hL', hL, p.grip > 0.5 ? sq : tq);
    this.root.localToWorld(this.tip.copy(hR).addScaledVector(bd, 1.24)); this.root.localToWorld(this.base.copy(hR).addScaledVector(bd, 0.42));

    // ---- legs
    const legs: ['L' | 'R', THREE.Vector3, number][] = [['L', fL, 1], ['R', fR, -1]];
    legs.forEach(([k2, f, sd], i) => { const h = V(sd * 0.105, -0.06, 0).applyQuaternion(hq).add(hip); const an = f.clone(); const w = this.root.localToWorld(f.clone()); const gy = this.lift > 0.05 ? 0 : heightAt(w.x, w.z) - pos.y; an.y += 0.09 + gy; this.reach(h, an, 0.83); this.limb('th' + k2, 'sh' + k2, h, an, 0.42, 0.42, V(sd * 0.18, 0, 1)); const fq = new THREE.Quaternion().setFromEuler(new THREE.Euler(clamp(f.y * 2.2, 0, 0.8), sd * 0.16, 0)); set('ft' + k2, an.clone().add(V(0, -0.09, 0)), fq); this.foot[i].copy(w); });
    this.root.updateMatrixWorld(true);
  }
  private reach(a: THREE.Vector3, b: THREE.Vector3, max: number) { const d = b.clone().sub(a), l = d.length(); if (l > max * 0.995) b.copy(a).addScaledVector(d, (max * 0.995) / l); }
  private limb(n1: string, n2: string, a: THREE.Vector3, b: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) {
    const d = b.clone().sub(a), L = clamp(d.length(), 0.05, l1 + l2 - 0.001); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); const pp = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); const j = a.clone().addScaledVector(d, x).addScaledVector(pp, h);
    const al = (n: string, u: THREE.Vector3, v: THREE.Vector3) => { const y = u.clone().sub(v).normalize(); const z = pp.clone().addScaledVector(y, -pp.dot(y)); if (z.lengthSq() < 1e-5) z.set(0, 0, 1); z.normalize(); this.m[n].matrix.makeBasis(y.clone().cross(z), y, z).setPosition(u); }; al(n1, a, j); al(n2, j, b);
  }
  private soft(dt: number, facing: number) {
    const w = (n: string, x: number, y: number, z: number) => V(x, y, z).applyMatrix4(this.m[n].matrix).applyMatrix4(this.root.matrixWorld); const f = facing - this.pose.spin * RAD - this.pose.ty * RAD * 0.8; const back = V(-Math.sin(f), 0, -Math.cos(f)); const ctr = w('hips', 0, 0, 0);
    this.cape.step(dt, w('torso', 0.2, 0.46, -0.13), w('torso', -0.2, 0.46, -0.13), back, ctr, this.time);
    const root = w('head', 0, 0.37, -0.02); const d = V(), n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let s = 0; s < n; s++) for (let i = 0; i < this.plume.length; i++) { const p = this.plume[i], q = this.pq[i]; if (p.lengthSq() === 0 || p.distanceToSquared(root) > 4) { p.copy(root); q.copy(p); } if (!i) { q.copy(p); p.copy(root); continue; } d.copy(p).sub(q).multiplyScalar(0.93); q.copy(p); p.add(d); p.y += (3.5 - i * 3.2) * h * h; p.addScaledVector(back, 9 * h * h); p.x += Math.sin(this.time * 6 + i) * 2 * h * h; d.copy(p).sub(this.plume[i - 1]); const l = d.length() || 1; p.copy(this.plume[i - 1]).addScaledVector(d, 0.082 / l); }
    this.plumeM.forEach((m, i) => { m.position.copy(this.plume[i]); m.rotation.y = f; });
  }
  get meshes() { return Object.values(this.m); }
}

/** Translucent afterimages left behind by a dash. */
export class Ghosts {
  group = new THREE.Group(); private pool: { ms: THREE.Mesh[]; t: number; mat: THREE.ShaderMaterial }[] = []; private i = 0;
  constructor(k: Knight, n = 5) { for (let i = 0; i < n; i++) { const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 }, uDepth: G.uDepth, uRes: G.uRes, uFxDepth: G.uFxDepth }, vertexShader: 'varying float vY; void main(){ vec4 w=modelMatrix*vec4(position,1.); vY=w.y; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'precision highp float; in float vY; out vec4 o; uniform float uA,uFxDepth; uniform highp sampler2D uDepth; uniform vec2 uRes; void main(){ if(uFxDepth>.5&&gl_FragCoord.z>texture(uDepth,gl_FragCoord.xy/uRes).r) discard; if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5) discard; o=vec4(vec3(.15,.75,1.1)*uA,uA*.3); }' });
      const ms = k.meshes.map((m) => { const g = new THREE.Mesh(m.geometry, mat); g.matrixAutoUpdate = false; g.layers.set(LAYER.FX); g.visible = false; g.frustumCulled = false; this.group.add(g); return g; }); this.pool.push({ ms, t: 0, mat }); } }
  snap(k: Knight) { const g = this.pool[this.i++ % this.pool.length]; g.t = 0.32; const s = k.meshes; g.ms.forEach((m, i) => { m.matrix.multiplyMatrices(k.root.matrixWorld, s[i].matrix); m.visible = true; }); }
  update(dt: number) { for (const g of this.pool) { if (g.t <= 0) continue; g.t -= dt; g.mat.uniforms.uA.value = Math.max(0, g.t / 0.32) * 0.8; if (g.t <= 0) g.ms.forEach((m) => (m.visible = false)); } }
}
