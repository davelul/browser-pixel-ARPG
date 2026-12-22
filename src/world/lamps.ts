import * as THREE from 'three';
import { CELL_TEXELS, G, LAMP_REACH } from '../engine/globals';
import type { Lamp } from './kit';

/**
 * Every fixed lamp of a map, sorted by the squares its light reaches. A shader looks up the square it is in and finds only
 * the lamps that matter there, so all lamps can burn at once however many there are.
 */
export function lampTable(lamps: Lamp[], size: number) {
  const n = Math.ceil(size / 1.5),
    side = size / n,
    room = CELL_TEXELS * 4,
    cells = new Uint8Array(n * n * room),
    lists = new Map<number, [number, number][]>(),
    all = lamps.slice(0, 255);
  let fullest = 0;
  all.forEach((l, i) => {
    const R = l.r * LAMP_REACH,
      at = (v: number) => Math.min(n - 1, Math.max(0, Math.floor((v + size / 2) / side)));
    for (let z = at(l.pos.z - R); z <= at(l.pos.z + R); z++)
      for (let x = at(l.pos.x - R); x <= at(l.pos.x + R); x++) {
        // nearest spot of the square to the lamp
        const near = (c: number, p: number) => Math.max(0, Math.abs((c + 0.5) * side - size / 2 - p) - side / 2),
          d = Math.hypot(near(x, l.pos.x), near(z, l.pos.z));
        if (d > R) continue;
        const k = z * n + x,
          q = lists.get(k);
        if (q) q.push([d / l.r, i]);
        else lists.set(k, [[d / l.r, i]]);
      }
  });
  for (const [k, q] of lists) {
    fullest = Math.max(fullest, q.length);
    q.sort((a, b) => a[0] - b[0]);
    q.slice(0, room).forEach(([, i], j) => (cells[k * room + j] = i + 1));
  }
  const w = Math.max(1, all.length),
    data = new Float32Array(w * 2 * 4);
  all.forEach((l, i) => {
    data.set([l.pos.x, l.pos.y, l.pos.z, l.r], i * 4);
    data.set([l.col.x, l.col.y, l.col.z, l.flick], (w + i) * 4);
  });
  const a = new THREE.DataTexture(cells, n * CELL_TEXELS, n, THREE.RGBAFormat, THREE.UnsignedByteType),
    b = new THREE.DataTexture(data, w, 2, THREE.RGBAFormat, THREE.FloatType);
  a.needsUpdate = b.needsUpdate = true;
  G.uLampCells.value = a;
  G.uLampData.value = b;
  G.uLampSide.value.set(size, n);
  return {
    /** Lamps in the fullest square. More than `room` and the weakest there are left out. */
    fullest,
    dispose() {
      a.dispose();
      b.dispose();
    },
  };
}
