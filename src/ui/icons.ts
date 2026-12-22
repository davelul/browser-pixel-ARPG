import * as THREE from 'three';
import type { Pipeline } from '../engine/pipeline';
import { solidMat, solidUniforms } from '../engine/materials';
import { pieceGeo, type Cls, type Gear } from '../entities/gear';
import { HeroModel } from '../entities/heromodel';
import { look, type Item } from '../game/items';

type X = CanvasRenderingContext2D;
const S = 32,
  cache = new Map<string, string>();
const grad = (x: X, a: string, b: string, y0 = 4, y1 = 28) => {
  const g = x.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
};
const poly = (x: X, c: string | CanvasGradient, ...p: number[]) => {
  x.fillStyle = c;
  x.beginPath();
  for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]);
  x.closePath();
  x.fill();
};
const disc = (x: X, c: string | CanvasGradient, px: number, py: number, r: number, r2 = r) => {
  x.fillStyle = c;
  x.beginPath();
  x.ellipse(px, py, r, r2, 0, 0, 7);
  x.fill();
};
const line = (x: X, c: string, w: number, ...p: number[]) => {
  x.strokeStyle = c;
  x.lineWidth = w;
  x.lineJoin = 'round';
  x.lineCap = 'round';
  x.beginPath();
  for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]);
  x.stroke();
};
const arc = (x: X, c: string, w: number, px: number, py: number, r: number, a: number, b: number) => {
  x.strokeStyle = c;
  x.lineWidth = w;
  x.lineCap = 'round';
  x.beginPath();
  x.arc(px, py, r, a, b);
  x.stroke();
};
const flame = (x: X, px: number, py: number, k: number) => {
  const f = (c: string, s: number) => {
    x.fillStyle = c;
    x.beginPath();
    x.moveTo(px, py - 11 * s * k);
    x.bezierCurveTo(px + 9 * s * k, py - 2 * s * k, px + 8 * s * k, py + 8 * s * k, px, py + 8 * s * k);
    x.bezierCurveTo(px - 8 * s * k, py + 8 * s * k, px - 8 * s * k, py, px - 3 * s * k, py - 4 * s * k);
    x.bezierCurveTo(px - 2 * s * k, py - 7 * s * k, px, py - 8 * s * k, px, py - 11 * s * k);
    x.fill();
  };
  f('#c8321a', 1);
  f('#ff8a2a', 0.76);
  f('#ffe08a', 0.42);
};
const blade = (x: X, x0: number, y0: number, x1: number, y1: number, w: number, a = '#eef4fb', b = '#93a4b8') => {
  const dx = x1 - x0,
    dy = y1 - y0,
    L = Math.hypot(dx, dy),
    nx = (-dy / L) * w,
    ny = (dx / L) * w,
    tx = x1 - (dx / L) * w * 1.6,
    ty = y1 - (dy / L) * w * 1.6;
  poly(x, a, x0 + nx, y0 + ny, tx + nx, ty + ny, x1, y1, x0, y0);
  poly(x, b, x0 - nx, y0 - ny, tx - nx, ty - ny, x1, y1, x0, y0);
};
const star = (x: X, c: string, px: number, py: number, r: number, n = 4, k = 0.35) => {
  const p: number[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * 6.283 - 1.571,
      q = i % 2 ? r * k : r;
    p.push(px + Math.cos(a) * q, py + Math.sin(a) * q);
  }
  poly(x, c, ...p);
};
const flake = (x: X, c: string, px: number, py: number, r: number, w: number) => {
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 3.1416 + 0.52,
      dx = Math.cos(a) * r,
      dy = Math.sin(a) * r;
    line(x, c, w, px - dx, py - dy, px + dx, py + dy);
    for (const s of [-1, 1])
      for (const q of [-0.7, 0.7])
        line(
          x,
          c,
          w * 0.8,
          px + dx * s * 0.55,
          py + dy * s * 0.55,
          px + dx * s * 0.55 + Math.cos(a + q + (s < 0 ? 3.1416 : 0)) * r * 0.34,
          py + dy * s * 0.55 + Math.sin(a + q + (s < 0 ? 3.1416 : 0)) * r * 0.34,
        );
  }
};
const bolt = (x: X, k = 1, ox = 0, oy = 0) => {
  const p = [19, 3, 9, 17, 15, 17, 12, 29, 24, 13, 17, 13, 21, 3].map((v, i) => (v - 16) * k + 16 + (i % 2 ? oy : ox));
  poly(x, grad(x, '#ffffff', '#7a8cff'), ...p);
};

const bottle = (x: CanvasRenderingContext2D, a: string, b: string) => {
  poly(x, '#7a5636', 13, 2, 19, 2, 19, 7, 13, 7);
  poly(x, '#d8e8ee', 13, 6, 19, 6, 19, 12, 25, 18, 25, 29, 7, 29, 7, 18, 13, 12);
  poly(x, grad(x, a, b, 14, 28), 12, 16, 20, 16, 23, 20, 23, 27, 9, 27, 9, 20);
  disc(x, '#ffffff', 12.5, 20, 1.6);
};
const DRAW: Record<string, (x: X) => void> = {
  attack: (x) => {
    blade(x, 10, 22, 27, 4, 2.8);
    line(x, '#e0aa3c', 3.4, 7, 17, 15, 25);
    line(x, '#6a4426', 3.4, 5, 27, 9, 23);
  },
  staff: (x) => {
    line(x, '#8a5a32', 3, 8, 28, 21, 11);
    disc(x, grad(x, '#f0d8ff', '#8a4af0', 2, 14), 23, 8, 5.5);
    arc(x, '#e0aa3c', 2, 23, 8, 7.4, 0.6, 3.6);
    star(x, '#ffffff', 21, 6, 3);
  },
  dash: (x) => {
    for (const [y, w, l] of [
      [8, 2, 5],
      [16, 2.4, 2],
      [24, 2, 7],
    ])
      line(x, '#7ac8ff', w, l, y, l + 11, y);
    poly(x, grad(x, '#ffffff', '#7ab4e8'), 15, 5, 29, 16, 15, 27, 19, 16);
  },
  blink: (x) => {
    arc(x, '#8a5af0', 2.6, 16, 16, 11, 0.4, 4.2);
    arc(x, '#d8b8ff', 2, 16, 16, 7, 3.4, 7.4);
    star(x, '#ffffff', 16, 16, 7, 4, 0.3);
    star(x, '#c8a0ff', 26, 6, 3.6);
    star(x, '#c8a0ff', 6, 26, 3);
  },
  whirl: (x) => {
    arc(x, '#ffd86a', 3.6, 16, 16, 11.5, -0.2, 3.4);
    arc(x, '#e08a2a', 3.4, 16, 16, 7.4, 2.8, 6.8);
    arc(x, '#fff0b8', 2.4, 16, 16, 3.4, 0, 4.4);
    poly(x, '#ffd86a', 27, 8, 31, 16, 22, 15);
  },
  slam: (x) => {
    blade(x, 16, 13, 16, 27, 3.2);
    line(x, '#e0aa3c', 3, 10, 12, 22, 12);
    line(x, '#6a4426', 3, 16, 10, 16, 5);
    for (const [a, b] of [
      [3, 24],
      [29, 24],
      [7, 18],
      [25, 18],
    ])
      line(x, '#ff9a3a', 2, a, b, 16 + (a - 16) * 0.55, 28);
    line(x, '#c86a2a', 2.4, 4, 29, 28, 29);
  },
  wave: (x) => {
    for (const [o, c, w] of [
      [0, '#2a6af0', 4],
      [4, '#5ac8ff', 3.4],
      [8, '#e0fbff', 2.4],
    ] as const)
      arc(x, c, w, 6 + o, 16, 12, -0.95, 0.95);
  },
  charge: (x) => {
    poly(x, grad(x, '#c8d4e2', '#6a7a90'), 11, 4, 26, 7, 26, 18, 18, 28, 11, 20);
    poly(x, '#c02a3a', 14, 8, 23, 10, 23, 17, 18, 23, 14, 18);
    poly(x, '#ffe08a', 17, 9, 20, 9.6, 20, 21, 17, 19);
    for (const y of [9, 15, 21]) line(x, '#ffd86a', 2, 1, y, 8, y);
  },
  runeblade: (x) => {
    flame(x, 19, 13, 1.1);
    blade(x, 9, 24, 25, 6, 2.6, '#fff3c8', '#ff9a3a');
    line(x, '#c8862a', 3, 7, 19, 14, 26);
    line(x, '#5a3420', 3, 4, 29, 8, 25);
  },
  shout: (x) => {
    poly(x, grad(x, '#ffd86a', '#a86a1a'), 4, 13, 13, 11, 22, 4, 22, 26, 13, 20, 4, 18);
    disc(x, '#7a4a12', 22, 15, 2.2, 11);
    for (const r of [4, 8]) arc(x, '#ffe8a8', 2, 22, 15, r + 3, -0.7, 0.7);
  },
  haul: (x) => {
    for (let i = 0; i < 4; i++) {
      x.strokeStyle = i % 2 ? '#8a98ac' : '#d8e2ee';
      x.lineWidth = 2.2;
      x.beginPath();
      x.ellipse(7 + i * 5, 25 - i * 5, 3.6, 2.4, -0.78, 0, 7);
      x.stroke();
    }
    arc(x, '#c8d4e2', 3, 24, 9, 5, -2.6, 1.9);
    poly(x, '#eef4fb', 18, 12, 21, 5, 15, 8);
  },
  doom: (x) => {
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9])
      line(x, '#ffc84a', 1.8, 16 + Math.sin(a) * 5, 20, 16 + Math.sin(a) * 15, 20 - Math.cos(a) * 17);
    blade(x, 16, 9, 16, 30, 4.2, '#fffbe0', '#ffd05a');
    line(x, '#e0862a', 3.4, 8, 9, 24, 9);
    disc(x, '#ff5a3a', 16, 4, 2.6);
  },
  fireball: (x) => {
    flame(x, 17, 17, 1.35);
  },
  nova: (x) => {
    arc(x, '#2a7ac8', 2.4, 16, 16, 13, 0, 7);
    flake(x, '#bff0ff', 16, 16, 11, 2.2);
    disc(x, '#ffffff', 16, 16, 2.4);
  },
  arc: (x) => {
    bolt(x);
  },
  meteor: (x) => {
    for (const [a, b, c, d, w, q] of [
      [30, 2, 16, 16, 7, '#ff8a2a'],
      [30, 9, 18, 19, 4, '#ffd86a'],
      [22, 1, 12, 13, 4, '#ff5a1a'],
    ] as const)
      line(x, q, w, a, b, c, d);
    disc(x, grad(x, '#a8705a', '#3a201c', 12, 30), 12, 20, 8.4);
    disc(x, '#5a2e24', 9, 18, 2.2);
    disc(x, '#5a2e24', 15, 23, 1.7);
    disc(x, '#ffb84a', 14, 16, 1.4);
  },
  blizzard: (x) => {
    disc(x, '#7a9ac0', 11, 9, 7, 5);
    disc(x, '#a8c4e0', 19, 8, 8, 6);
    disc(x, '#c8dcf0', 15, 10, 9, 4);
    for (const [a, b] of [
      [8, 17],
      [16, 18],
      [24, 16],
      [12, 24],
      [21, 24],
    ])
      poly(x, '#bff0ff', a, b, a + 3, b, a - 0.5, b + 7);
  },
  beam: (x) => {
    line(x, '#5a1ab0', 9, 6, 26, 27, 5);
    line(x, '#c86aff', 5.4, 6, 26, 27, 5);
    line(x, '#ffffff', 2, 6, 26, 27, 5);
    star(x, '#f0c8ff', 26, 6, 6);
  },
  bubble: (x) => {
    disc(x, 'rgba(120,90,230,.95)', 16, 16, 12.5);
    disc(x, '#4a3a9a', 16, 16, 9.6);
    arc(x, '#e8dcff', 2.4, 16, 16, 10.6, 3.4, 4.7);
    line(x, '#ffe08a', 2.2, 16, 9.5, 16, 16, 21, 19);
  },
  starfall: (x) => {
    star(x, '#ff9a4a', 9, 11, 8, 5, 0.45);
    star(x, '#8fe4ff', 23, 9, 7, 5, 0.45);
    star(x, '#c8a0ff', 16, 23, 8.4, 5, 0.45);
    line(x, '#ffd8a8', 1.6, 3, 3, 6, 7);
    line(x, '#d0f4ff', 1.6, 27, 1, 25, 4);
  },
  coin: (x) => {
    disc(x, '#a86a10', 16, 17, 11, 12);
    disc(x, grad(x, '#ffe88a', '#f0a82a'), 16, 16, 10.5, 11.5);
    disc(x, '#c88418', 16, 16, 7, 8);
    disc(x, '#ffd05a', 16.5, 16.5, 6, 7);
    poly(x, '#fff3b8', 14, 11, 17, 11, 17, 21, 14, 21);
  },
  gel: (x) => {
    x.fillStyle = grad(x, '#b8f86a', '#3a9a22');
    x.beginPath();
    x.moveTo(3, 26);
    x.bezierCurveTo(1, 4, 31, 4, 29, 26);
    x.closePath();
    x.fill();
    disc(x, '#1a3a14', 11, 18, 1.8, 2.6);
    disc(x, '#1a3a14', 20, 18, 1.8, 2.6);
    disc(x, '#eaffc8', 11, 11, 2.6, 1.8);
  },
  core: (x) => {
    poly(x, grad(x, '#d8f8ff', '#2a5ad0'), 16, 3, 25, 13, 16, 29, 7, 13);
    poly(x, '#8fd4ff', 16, 3, 16, 29, 7, 13);
    poly(x, '#ffffff', 16, 6, 19, 13, 16, 14, 13, 13);
  },
  herb: (x) => {
    line(x, '#25745a', 2.4, 16, 29, 16, 14);
    for (const [a, b, r] of [
      [10, 18, 0.6],
      [22, 16, -0.6],
      [16, 9, 0],
    ] as const) {
      x.save();
      x.translate(a, b);
      x.rotate(r);
      poly(x, grad(x, '#c8ffe4', '#3aa884', -8, 8), 0, -8, 4.5, 0, 0, 8, -4.5, 0);
      x.restore();
    }
  },
  potion: (x) => {
    poly(x, '#c89a5a', 13, 3, 19, 3, 19, 7, 13, 7);
    poly(x, '#d8e8ee', 12, 7, 20, 7, 20, 12, 12, 12);
    disc(x, '#d8e8ee', 16, 20, 9.6);
    disc(x, grad(x, '#9affb0', '#1f9a5a', 14, 28), 16, 21, 7.8, 7);
    disc(x, '#eafff0', 12.5, 18, 1.8);
  },
  'brew-bear': (x) => bottle(x, '#ffb060', '#8a4a1a'),
  'brew-fire': (x) => bottle(x, '#ffb03a', '#c8280f'),
  'brew-hare': (x) => bottle(x, '#c8ffb0', '#2f9a4a'),
  'brew-magpie': (x) => bottle(x, '#fff0a0', '#c8901a'),
  bag: (x) => {
    arc(x, '#8a5a30', 3, 16, 9, 5, 3.1, 6.3);
    poly(x, grad(x, '#c88a50', '#7a4a24'), 5, 11, 27, 11, 29, 27, 3, 27);
    poly(x, '#5e3818', 4, 11, 28, 11, 27, 17, 16, 20, 5, 17);
    disc(x, '#ffd86a', 16, 18, 2.6);
  },
  gear: (x) => {
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      line(x, '#aab6c4', 5, 16 + Math.cos(a) * 8, 16 + Math.sin(a) * 8, 16 + Math.cos(a) * 11.5, 16 + Math.sin(a) * 11.5);
    }
    disc(x, grad(x, '#d8e2ec', '#7a8898'), 16, 16, 9);
    disc(x, '#141c22', 16, 16, 3.8);
  },
  chat: (x) => {
    x.fillStyle = grad(x, '#ffffff', '#c8d4dc');
    x.beginPath();
    x.roundRect(3, 5, 26, 17, 5);
    x.fill();
    poly(x, '#c8d4dc', 9, 20, 17, 20, 9, 28);
    for (const a of [10, 16, 22]) disc(x, '#3a4a56', a, 13.5, 1.9);
  },
  people: (x) => {
    disc(x, '#8a9aac', 22, 11, 4.4);
    disc(x, '#6a7a8c', 22, 25, 7, 7);
    disc(x, '#e8c8a0', 12, 10, 5.4);
    disc(x, '#c03a4a', 12, 27, 9, 9);
  },
  lock: (x) => {
    arc(x, '#aab6c4', 3.4, 16, 13, 6, 3.1, 6.3);
    x.fillStyle = grad(x, '#e0b04a', '#8a5a1a', 13, 28);
    x.fillRect(7, 13, 18, 15);
    disc(x, '#3a240c', 16, 19, 2.3);
    line(x, '#3a240c', 2.4, 16, 19, 16, 24);
  },
  check: (x) => line(x, '#8af06a', 5, 6, 17, 13, 24, 26, 8),
  skull: (x) => {
    disc(x, '#e8dfc8', 16, 14, 10.5, 10);
    x.fillStyle = '#d0c4a8';
    x.fillRect(10, 21, 12, 6);
    disc(x, '#1a1418', 12, 14, 3);
    disc(x, '#1a1418', 20, 14, 3);
    poly(x, '#1a1418', 16, 17, 18, 20, 14, 20);
    for (const a of [13, 16, 19]) line(x, '#1a1418', 1, a, 23, a, 27);
  },
  clock: (x) => {
    disc(x, '#c89a4a', 16, 16, 12.5);
    disc(x, '#f4ecd8', 16, 16, 10);
    line(x, '#3a2c20', 2.4, 16, 9, 16, 16, 21, 18);
  },
  heart: (x) => {
    x.fillStyle = grad(x, '#ff8a7a', '#b81a34');
    x.beginPath();
    x.moveTo(16, 28);
    x.bezierCurveTo(-4, 13, 7, 0, 16, 10);
    x.bezierCurveTo(25, 0, 36, 13, 16, 28);
    x.fill();
    disc(x, '#ffd8d0', 10, 10, 2.4);
  },
  up: (x) => poly(x, '#8af06a', 16, 5, 28, 19, 20, 19, 20, 27, 12, 27, 12, 19, 4, 19),
  star: (x) => star(x, '#ffd86a', 16, 17, 14, 5, 0.45),
  // empty equipment slots
  sword: (x) => DRAW.attack(x),
  helm: (x) => {
    poly(x, grad(x, '#b8c4d2', '#5a6878'), 6, 17, 8, 8, 16, 4, 24, 8, 26, 17, 25, 28, 19, 28, 19, 19, 13, 19, 13, 28, 7, 28);
  },
  chest: (x) => {
    poly(x, grad(x, '#b8c4d2', '#5a6878'), 4, 7, 11, 4, 16, 8, 21, 4, 28, 7, 27, 15, 23, 15, 22, 28, 10, 28, 9, 15, 5, 15);
  },
  gloves: (x) => {
    poly(x, grad(x, '#b8c4d2', '#5a6878'), 9, 28, 9, 17, 5, 13, 8, 10, 12, 13, 12, 4, 23, 4, 24, 17, 22, 28);
  },
  boots: (x) => {
    poly(x, grad(x, '#b8c4d2', '#5a6878'), 9, 4, 19, 4, 19, 18, 28, 22, 28, 28, 9, 28);
  },
  shoulder: (x) => {
    disc(x, grad(x, '#b8c4d2', '#5a6878', 8, 24), 16, 20, 12, 11);
    x.clearRect(0, 22, 32, 10);
    poly(x, '#8a98a8', 3, 20, 29, 20, 30, 25, 2, 25);
  },
  legs: (x) => {
    poly(x, grad(x, '#b8c4d2', '#5a6878'), 7, 4, 25, 4, 27, 28, 18, 28, 16, 13, 14, 28, 5, 28);
  },
  cape: (x) => {
    poly(x, grad(x, '#b8c4d2', '#5a6878'), 11, 4, 21, 4, 28, 28, 22, 25, 16, 29, 10, 25, 4, 28);
  },
  ring: (x) => {
    arc(x, '#b8c4d2', 4, 16, 20, 8, 0, 6.3);
    poly(x, '#b8c4d2', 16, 3, 21, 8, 16, 13, 11, 8);
  },
  amulet: (x) => {
    arc(x, '#d8b85a', 2.4, 16, 9, 9, 0.2, 2.94);
    poly(x, grad(x, '#ffb8e8', '#c83a9a', 14, 30), 16, 14, 23, 21, 16, 30, 9, 21);
  },
};
/** Shade to a few levels and add a dark rim, so vector shapes sit with the rest of the pixel art. */
function finish(c: HTMLCanvasElement) {
  const x = c.getContext('2d')!,
    d = x.getImageData(0, 0, S, S),
    p = d.data,
    solid = new Uint8Array(S * S);
  for (let i = 0; i < S * S; i++) {
    solid[i] = p[i * 4 + 3] > 110 ? 1 : 0;
    for (let k = 0; k < 3; k++) p[i * 4 + k] = Math.min(255, Math.round(p[i * 4 + k] / 16) * 16);
    p[i * 4 + 3] = solid[i] ? 255 : 0;
  }
  for (let y = 0; y < S; y++)
    for (let q = 0; q < S; q++) {
      const i = y * S + q;
      if (!solid[i] && ((q > 0 && solid[i - 1]) || (q < S - 1 && solid[i + 1]) || (y > 0 && solid[i - S]) || (y < S - 1 && solid[i + S]))) {
        p[i * 4] = 14;
        p[i * 4 + 1] = 12;
        p[i * 4 + 2] = 18;
        p[i * 4 + 3] = 255;
      }
    }
  x.putImageData(d, 0, 0);
}
export function icon(n: string): string {
  const hit = cache.get(n);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  (DRAW[n] ?? DRAW.star)(c.getContext('2d')!);
  finish(c);
  const u = c.toDataURL();
  cache.set(n, u);
  return u;
}
export const img = (n: string, cls = '') => `<img src="${icon(n)}" alt="" class="${cls}">`;

const LUM = new Uint8Array(256).map((_, i) => Math.min(255, Math.round(Math.pow(i / 255, 0.52) * 285)));
/** A portrait of the actual piece of gear, drawn once with the game's own renderer. */
export function itemIcon(pipe: Pipeline, it: Item, cls: Cls): string {
  const k = `i${it.id}${it.cls ?? cls}`,
    hit = cache.get(k);
  if (hit) return hit;
  const c = it.cls ?? cls,
    L = look(it, c, it.slot),
    u = solidUniforms();
  u.uTrim.value.set(L.trim);
  u.uCloth.value.set(L.cloth);
  u.uMetal.value.set(L.metal);
  u.uBlade.value.set(L.glow).multiplyScalar(0.5 + L.rar * 0.2);
  u.uGlow.value.set(L.glow);
  const geo = pieceGeo(it.slot, L, c);
  geo.computeBoundingSphere();
  const b = geo.boundingSphere!,
    mat = solidMat(u),
    m = new THREE.Mesh(geo, mat),
    g = new THREE.Group(),
    n = 40;
  m.position.copy(b.center).negate();
  g.add(m);
  if (it.slot === 'sword') {
    const y = pipe.right.clone().add(pipe.up).normalize(),
      z = pipe.view.clone(),
      t = y.clone().cross(z);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(t, y, z));
  } else g.rotation.y = 0.5;
  const r = shot(pipe, g, n, b.radius * (it.slot === 'sword' ? 0.76 : 0.92));
  geo.dispose();
  mat.dispose();
  cache.set(k, r);
  return r;
}
/** The hero as they look right now, for menus. */
export function portrait(pipe: Pipeline, cls: Cls, gear: Gear, key: string): string {
  const hit = cache.get(key);
  if (hit) return hit;
  const h = new HeroModel(cls, gear),
    p = new THREE.Vector3(),
    v = new THREE.Vector3();
  for (let i = 0; i < 40; i++) h.update(1 / 30, p, 0.5, v);
  const g = new THREE.Group();
  h.group.position.y -= 0.98;
  g.add(h.group);
  const r = shot(pipe, g, 128, 1.2);
  h.dispose();
  cache.set(key, r);
  return r;
}
function shot(pipe: Pipeline, g: THREE.Object3D, n: number, half: number) {
  const px = pipe.sprite(g, n, half),
    cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const x = cv.getContext('2d')!,
    d = x.createImageData(n, n),
    o = d.data,
    at = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && px[(j * n + i) * 4 + 3] > 20;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const s = (j * n + i) * 4,
        t = ((n - 1 - j) * n + i) * 4;
      if (px[s + 3] > 20) {
        o[t] = LUM[px[s]];
        o[t + 1] = LUM[px[s + 1]];
        o[t + 2] = LUM[px[s + 2]];
        o[t + 3] = 255;
      } else if (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) {
        o[t] = 12;
        o[t + 1] = 10;
        o[t + 2] = 16;
        o[t + 3] = 255;
      }
    }
  x.putImageData(d, 0, 0);
  return cv.toDataURL();
}
