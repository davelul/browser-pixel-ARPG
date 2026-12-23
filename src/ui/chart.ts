import { AFFIX } from '../entities/enemy';
import { isNest } from '../entities/nests';
import type { Game } from '../game/game';
import { edgeAt, mapSize, trailAt, waterDepth } from '../world/terrain';

/** Metres shown from the middle of the map to its rim, and pixels per metre in the drawing underneath. */
const VIEW = 34,
  PX = 5;
const K = Math.SQRT1_2;

/** The next spot to walk towards: a little further along the road, or the place itself once it is close. */
export function guide(g: Game): { x: number; z: number; name: string; far: number } | null {
  const J = g.map.def.journey;
  if (!J || g.quest.s !== 'go' || g.bossE || g.won) return null;
  const i = g.quest.i,
    c = J.zones[i] ?? { x: 0, z: 0, r: g.map.R, name: g.map.def.bossName },
    p = g.me.pos,
    far = Math.max(0, Math.hypot(c.x - p.x, c.z - p.z) - c.r);
  if (!i || far <= 0) return { x: c.x, z: c.z, name: c.name, far };
  const pts = J.paths[i - 1].pts;
  let near = 0,
    best = 1e9;
  pts.forEach(([x, z], k) => {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < best) [best, near] = [d, k];
  });
  // Off the road the way back to it comes first, so nobody is led into the trees.
  const [x, z] = pts[Math.min(pts.length - 1, best > 4.5 ? near : near + 1)];
  return { x, z, name: c.name, far };
}

/** The round map in the corner. Turned like the camera, so up on the map is up on the screen. */
export class Chart {
  private base = document.createElement('canvas');
  private of: unknown = null;
  private half = 0;

  /** Draw the ground once per map. */
  private bake(g: Game) {
    this.of = g.map;
    const h = (this.half = mapSize() * 0.5),
      n = Math.ceil(h * 2 * PX),
      c = this.base,
      x = ((c.width = c.height = n), c.getContext('2d')!),
      im = x.createImageData(n, n),
      d = im.data;
    for (let j = 0, o = 0; j < n; j++)
      for (let i = 0; i < n; i++, o += 4) {
        const u = i / PX - h,
          v = j / PX - h,
          wx = (u + v) * K,
          wz = (v - u) * K,
          e = edgeAt(wx, wz);
        if (e > 0.9) continue;
        const wet = e < 0 && waterDepth(wx, wz) > 0.06,
          col = e > -0.6 ? [16, 13, 20] : wet ? [86, 140, 176] : trailAt(wx, wz) < 1.7 ? [205, 184, 146] : [140, 132, 126];
        d[o] = col[0];
        d[o + 1] = col[1];
        d[o + 2] = col[2];
        d[o + 3] = 235;
      }
    x.putImageData(im, 0, 0);
  }

  draw(x: CanvasRenderingContext2D, g: Game, cx: number, cy: number, r: number) {
    const J = g.map.def.journey;
    if (!J) return;
    if (this.of !== g.map) this.bake(g);
    const p = g.me.pos,
      mu = (p.x - p.z) * K,
      mv = (p.x + p.z) * K,
      s = r / VIEW,
      at = (wx: number, wz: number): [number, number] => [((wx - wz) * K - mu) * s, ((wx + wz) * K - mv) * s],
      dot = (wx: number, wz: number, size: number, col: string, rim = false) => {
        let [a, b] = at(wx, wz);
        const l = Math.hypot(a, b);
        if (l > r - 5) {
          if (!rim) return;
          a *= (r - 5) / l;
          b *= (r - 5) / l;
        }
        for (const [c, m] of [
          ['#0a0a0e', size * 0.58 + 1.2],
          [col, size * 0.58],
        ] as const) {
          x.fillStyle = c;
          x.beginPath();
          x.arc(a, b, m, 0, 7);
          x.fill();
        }
      };
    x.save();
    x.translate(cx, cy);
    x.beginPath();
    x.arc(0, 0, r, 0, 7);
    x.fillStyle = '#0c0b11b0';
    x.fill();
    x.save();
    x.clip();
    const w = this.half * 2 * s;
    x.globalAlpha = 0.85;
    x.drawImage(this.base, (-this.half - mu) * s, (-this.half - mv) * s, w, w);
    x.globalAlpha = 1;
    J.zones.forEach((z, i) => dot(z.x, z.z, 5, i < g.quest.i ? '#ffd86a' : '#5a5462'));
    J.sides.forEach((z, i) => g.quest.sides[i] < 2 && dot(z.x, z.z, 5, '#c98aff'));
    for (const q of g.props) if (q.kind === 'chest' && !q.s) dot(q.pos.x, q.pos.z, 4, '#ffb84a');
    // What is hidden stays off the map. What has shown itself is marked.
    for (const q of g.props) {
      if (q.kind === 'seal' || q.kind === 'shrine') dot(q.pos.x, q.pos.z, 4, '#c8a8ff');
      if (q.kind === 'wisp' && !q.s && !q.gone) dot(q.pos.x, q.pos.z, 3, '#9fe8ff');
    }
    for (const e of g.enemies)
      if (!e.away && !e.dead)
        dot(
          e.pos.x,
          e.pos.z,
          e.def.boss ? 7 : isNest(e.kind) || (e.affix && AFFIX[e.affix].rare) ? 6 : e.affix ? 5 : 3,
          e.affix ? AFFIX[e.affix].col : '#ff5a4a',
          !!e.def.boss || isNest(e.kind) || e.affix === 'tyv',
        );
    x.restore();
    const to = guide(g);
    if (to) {
      const c = J.zones[g.quest.i] ?? { x: 0, z: 0 },
        beat = 6 + Math.abs(Math.sin(performance.now() / 320)) * 2;
      dot(c.x, c.z, beat, '#fff0b0', true);
    }
    for (const h of g.heroes.values()) if (h !== g.me && !h.away) dot(h.pos.x, h.pos.z, 5, h.alive ? '#8af06a' : '#ff8a7a', true);
    // the hero, pointing the way they face
    x.rotate(Math.PI * 0.75 - g.me.face);
    for (const [col, m] of [
      ['#0a0a0e', 7],
      ['#ffffff', 4.6],
    ] as const) {
      x.fillStyle = col;
      x.beginPath();
      x.moveTo(m * 1.2, 0);
      x.lineTo(-m, m * 0.85);
      x.lineTo(-m, -m * 0.85);
      x.fill();
    }
    x.restore();
    for (const [col, lw] of [
      ['#08070b', 6],
      ['#6a6070', 2],
    ] as const) {
      x.strokeStyle = col;
      x.lineWidth = lw;
      x.beginPath();
      x.arc(cx, cy, r, 0, 7);
      x.stroke();
    }
  }
}
