import * as THREE from 'three';
import { bakeMat, groundLiteMat } from './materials';

/** Metres along each side of a square, and how many squares the store holds each way. */
const TILE = 6.5,
  N = 8,
  SIDE = TILE * N,
  PX = 2048;

/**
 * The ground at the lowest quality. Its pattern costs far more to work out than anything else in the picture, and it never
 * changes, so it is painted once per square metre into a texture that follows the hero. The texture wraps around: a square
 * that falls behind on one side is painted again as the next one ahead.
 */
export class Floor {
  private rt = new THREE.WebGLRenderTarget(PX, PX, {
    count: 2,
    depthBuffer: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
  });
  private has = new Array<string>(N * N).fill('');
  private tile = new THREE.Vector4();
  private tiles = new THREE.Vector3(0, 0, SIDE);
  private paint: THREE.ShaderMaterial;
  mat: THREE.ShaderMaterial;
  constructor(glow: THREE.Color) {
    this.paint = bakeMat(glow, this.tile);
    this.mat = groundLiteMat(glow, this.rt.textures[0], this.rt.textures[1], this.tiles);
  }
  /** Paint every missing square within `r` metres of a place, and one more that will soon be needed. */
  follow(x: number, z: number, r: number, pass: (m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget) => void) {
    const cx = Math.round(x / TILE),
      cz = Math.round(z / TILE),
      px = PX / N,
      late: { i: number; j: number; d: number }[] = [];
    this.tiles.set(cx * TILE, cz * TILE, SIDE);
    for (let i = cx - N / 2; i < cx + N / 2; i++)
      for (let j = cz - N / 2; j < cz + N / 2; j++)
        if (this.has[this.slot(i, j)] !== `${i},${j}`)
          late.push({
            i,
            j,
            d: Math.max(Math.abs((i + 0.5) * TILE - x), Math.abs((j + 0.5) * TILE - z)) - TILE / 2,
          });
    late.sort((a, b) => a.d - b.d);
    for (const [n, { i, j, d }] of late.entries()) {
      if (n && d > r) break;
      const u = ((i % N) + N) % N,
        v = ((j % N) + N) % N;
      this.has[this.slot(i, j)] = `${i},${j}`;
      this.tile.set(i * TILE, j * TILE, TILE, 0);
      this.rt.viewport.set(u * px, v * px, px, px);
      this.rt.scissor.copy(this.rt.viewport);
      this.rt.scissorTest = true;
      // three.js skips uniforms when one material is drawn twice in a row
      this.paint.uniformsNeedUpdate = true;
      pass(this.paint, this.rt);
    }
  }
  private slot(i: number, j: number) {
    return (((i % N) + N) % N) * N + (((j % N) + N) % N);
  }
  dispose() {
    this.rt.dispose();
    this.paint.dispose();
    this.mat.dispose();
  }
}
