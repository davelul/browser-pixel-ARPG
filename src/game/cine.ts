import * as THREE from 'three';
import { clamp, damp } from '../engine/util';
import { PITCH, YAW, type Pipeline } from '../engine/pipeline';

export interface Shot {
  T: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  zoom: [number, number];
  yaw?: [number, number];
  pitch?: [number, number];
  at?: () => void;
}
/** Short camera moves. They take over the view, never the simulation. */
export class Cine {
  private shots: Shot[] = [];
  private i = 0;
  private t = 0;
  private done: (() => void) | null = null;
  on = false;
  age = 0;
  constructor(
    private pipe: Pipeline,
    private onState: (on: boolean) => void,
  ) {}
  play(shots: Shot[], done?: () => void) {
    this.shots = shots;
    this.i = 0;
    this.t = 0;
    this.age = 0;
    this.done = done ?? null;
    if (!this.on) this.onState(true);
    this.on = true;
    shots[0].at?.();
  }
  stop() {
    if (!this.on) return;
    this.on = false;
    this.onState(false);
    const d = this.done;
    this.done = null;
    d?.();
  }
  update(dt: number) {
    if (!this.on) return false;
    this.t += dt;
    this.age += dt;
    const s = this.shots[this.i],
      u = clamp(this.t / s.T, 0, 1),
      e = u * u * (3 - 2 * u),
      L = (p: [number, number] | undefined, d: number) => (p ? p[0] + (p[1] - p[0]) * e : d),
      P = this.pipe;
    P.target.lerpVectors(s.from, s.to, e);
    P.zoom = L(s.zoom, 1);
    P.yaw = L(s.yaw, YAW);
    P.pitch = L(s.pitch, PITCH);
    if (u >= 1) {
      this.i++;
      this.t = 0;
      if (this.i >= this.shots.length) this.stop();
      else this.shots[this.i].at?.();
    }
    return true;
  }
  /** Ease back to the play view after a shot, or to a small temporary push-in. */
  rest(dt: number, zoom: number) {
    const k = damp(4.5, dt),
      P = this.pipe;
    P.zoom += (zoom - P.zoom) * k;
    P.yaw += (YAW - P.yaw) * k;
    P.pitch += (PITCH - P.pitch) * k;
    if (Math.abs(P.zoom - zoom) < 0.002) P.zoom = zoom;
    if (Math.abs(P.yaw - YAW) < 0.0005) P.yaw = YAW;
    if (Math.abs(P.pitch - PITCH) < 0.0005) P.pitch = PITCH;
  }
}
