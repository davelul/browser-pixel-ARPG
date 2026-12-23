import * as THREE from 'three';
import type { Pipeline } from '../engine/pipeline';
import { solidMat, solidUniforms } from '../engine/materials';
import { pieceGeo, type Cls, type Gear } from '../entities/gear';
import { HeroModel } from '../entities/heromodel';
import { GOODS, look, type Item } from '../game/items';
import { spellIcons } from './spellicons';

type X = CanvasRenderingContext2D;
/** Icons are drawn on a grid of S, with FINE pixels to each step. */
const S = 32,
  FINE = 4,
  ITEM = 144,
  HERO = 560,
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
  sixth: (x) => {
    for (const [a, c] of [
      [-6, '#8a2a3a'],
      [0, '#e05a6a'],
      [6, '#ffb0b8'],
    ] as const)
      line(x, c, 3, 9 + a, 27, 17 + a, 5);
    star(x, '#fff3c0', 25, 8, 5);
  },
  backstab: (x) => {
    disc(x, '#3a4458', 13, 8, 5);
    poly(x, grad(x, '#5a6a84', '#2a3244', 12, 30), 4, 30, 5, 17, 11, 13, 17, 14, 21, 18, 21, 30);
    blade(x, 29, 14, 14, 23, 2.4);
    line(x, '#c8a050', 2.6, 26, 11, 30, 18);
    line(x, '#e03a4a', 2.4, 13, 24, 12, 29);
  },
  relentless: (x) => {
    arc(x, '#e05a6a', 3.4, 16, 16, 11, -2.2, 3.1);
    poly(x, '#e05a6a', 2, 9, 13, 4, 11, 13);
    blade(x, 11, 23, 22, 9, 2.4);
  },
  deathdance: (x) => {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 - 1.2;
      blade(x, 16 + Math.cos(a) * 4, 16 + Math.sin(a) * 4, 16 + Math.cos(a + 0.5) * 14.5, 16 + Math.sin(a + 0.5) * 14.5, 2.8);
      arc(x, '#e05a6a', 2, 16, 16, 12, a + 0.9, a + 1.9);
    }
    disc(x, '#ff8a9a', 16, 16, 3);
  },
  swift: (x) => {
    poly(x, grad(x, '#c8884a', '#7a4a24'), 11, 5, 19, 5, 19, 17, 28, 21, 28, 26, 11, 26);
    line(x, '#fff3c0', 2, 11, 27, 28, 27);
    for (const [y, l] of [
      [9, 3],
      [15, 1],
      [21, 4],
    ])
      line(x, '#a8e8ff', 2, l, y, l + 6, y);
  },
  veilhit: (x) => {
    disc(x, '#3a2a5a', 11, 18, 10, 11);
    disc(x, '#5a4288', 9, 15, 6, 7);
    blade(x, 11, 21, 30, 6, 2.6);
    line(x, '#c8a8ff', 2, 8, 17, 15, 26);
  },
  longveil: (x) => {
    disc(x, '#2a1e44', 16, 16, 13);
    arc(x, '#8a6ad0', 2.6, 16, 16, 10, -1.57, 2.6);
    line(x, '#d8c0ff', 2.4, 16, 9, 16, 16, 21, 19);
  },
  smokestep: (x) => {
    for (const [a, b, r, c] of [
      [8, 22, 7, '#6a6480'],
      [17, 24, 6, '#827c98'],
      [12, 14, 6, '#a49eb8'],
    ] as const)
      disc(x, c, a, b, r);
    poly(x, '#e8dcff', 18, 5, 30, 12, 19, 19, 22, 12);
  },
  secondstep: (x) => {
    poly(x, '#6a8ac0', 3, 6, 15, 16, 3, 26, 7, 16);
    poly(x, grad(x, '#ffffff', '#7ab4e8'), 15, 6, 29, 16, 15, 26, 19, 16);
  },
  escape: (x) => {
    poly(x, '#e03a4a', 13, 28, 3, 17, 3, 10, 8, 7, 13, 11, 18, 7, 23, 10, 23, 17);
    for (const [a, b, r] of [
      [22, 12, 4],
      [27, 18, 3.4],
      [21, 22, 5],
      [28, 8, 2.4],
    ])
      disc(x, '#a49eb8', a, b, r);
  },
  nightform: (x) => {
    disc(x, '#f4e8b8', 20, 12, 10);
    disc(x, '#d8c890', 23, 9, 2);
    poly(x, '#1e1630', 13, 7, 20, 14, 22, 30, 4, 30, 6, 14);
    disc(x, '#0a0612', 13, 15, 4, 5);
    disc(x, '#c8a8ff', 11.4, 15, 1.1);
    disc(x, '#c8a8ff', 14.8, 15, 1.1);
  },
  toxin: (x) => {
    blade(x, 8, 20, 27, 4, 3);
    line(x, '#c8a050', 3, 5, 16, 13, 24);
    line(x, '#7ae03a', 2.4, 17, 14, 25, 7);
    poly(x, '#7ae03a', 20, 15, 24, 24, 16, 24);
    disc(x, '#7ae03a', 20, 25, 4);
    disc(x, '#e0ffb0', 18.6, 24, 1.3);
  },
  plague: (x) => {
    for (const [a, b, r, c] of [
      [9, 14, 6.5, '#3a7a2a'],
      [22, 13, 7.5, '#4a9a30'],
      [16, 9, 7, '#7ac84a'],
    ] as const)
      disc(x, c, a, b, r);
    disc(x, '#e8e0c8', 16, 23, 6, 5.4);
    disc(x, '#1a2412', 13.8, 22.6, 1.7);
    disc(x, '#1a2412', 18.2, 22.6, 1.7);
  },
  wake: (x) => {
    for (const [o, c] of [
      [-9, '#2c1c4c'],
      [-3, '#5a36a0'],
      [4, '#c8a8ff'],
    ] as const)
      poly(x, c, 8 + o, 4, 18 + o, 16, 8 + o, 28, 14 + o, 28, 25 + o, 16, 14 + o, 4);
    star(x, '#e8d8ff', 6, 16, 6, 6, 0.4);
  },
  gloom: (x) => {
    disc(x, '#1c1230', 16, 21, 15, 8.5);
    arc(x, '#8a5ae0', 2, 16, 21, 10, 0.4, 4.2);
    for (const [a, h, w] of [
      [5, 13, 2.4],
      [12, 20, 3],
      [20, 22, 3],
      [27, 14, 2.4],
    ])
      poly(x, a % 2 ? '#7a4ad0' : '#a880f4', a - w, 23, a + w * 0.4, 23 - h, a + w, 23);
    disc(x, '#f0e4ff', 13, 21, 1.5, 2);
    disc(x, '#f0e4ff', 19, 21, 1.5, 2);
  },
  shadow: (x) => {
    for (const [o, c] of [
      [6, '#c8b0ff'],
      [-5, '#2a1a4c'],
    ] as const) {
      disc(x, c, 16 + o, 9, 5.2);
      poly(x, c, 7.5 + o, 30, 9.5 + o, 18, 16 + o, 14, 22.5 + o, 18, 24.5 + o, 30);
    }
    disc(x, '#b088ff', 9, 9, 1.2);
    disc(x, '#b088ff', 13, 9, 1.2);
  },
  shadeblade: (x) => {
    blade(x, 3, 28, 22, 5, 3, '#8a62e0', '#2e1c56');
    blade(x, 11, 30, 30, 7, 3, '#f0e8ff', '#a088e0');
    star(x, '#d8c0ff', 24, 5, 5, 4, 0.3);
  },
  legion: (x) => {
    for (const [px, k, c] of [
      [6, 0.8, '#3a2670'],
      [26, 0.8, '#3a2670'],
      [16, 1.1, '#8a62e0'],
    ] as const) {
      disc(x, c, px, 13 - 4 * k, 4.6 * k);
      poly(x, c, px - 7 * k, 30, px - 5.5 * k, 18, px, 13, px + 5.5 * k, 18, px + 7 * k, 30);
      disc(x, '#f0e4ff', px - 1.8 * k, 13 - 4 * k, 1.1 * k);
      disc(x, '#f0e4ff', px + 1.8 * k, 13 - 4 * k, 1.1 * k);
    }
  },
  burst: (x) => {
    star(x, '#5a36a0', 16, 16, 16, 11, 0.55);
    star(x, '#a880f4', 16, 16, 11, 9, 0.5);
    disc(x, '#140a26', 16, 13, 4.4);
    poly(x, '#140a26', 10, 25, 11.5, 18, 20.5, 18, 22, 25);
  },
  swap: (x) => {
    arc(x, '#c8a8ff', 3, 16, 16, 12, -2.7, -0.5);
    poly(x, '#c8a8ff', 30, 6, 29, 15, 21, 11);
    arc(x, '#6a42b8', 3, 16, 16, 12, 0.44, 2.64);
    poly(x, '#6a42b8', 2, 26, 3, 17, 11, 21);
    disc(x, '#f0e4ff', 11.5, 16, 3.4);
    disc(x, '#3a2670', 20.5, 16, 3.4);
  },
  eclipse: (x) => {
    for (let i = 0; i < 12; i++) {
      const a = i * 0.5236,
        r = i % 2 ? 12.5 : 16;
      line(x, i % 2 ? '#8a5ae0' : '#d8c0ff', 2, 16 + Math.cos(a) * 9, 16 + Math.sin(a) * 9, 16 + Math.cos(a) * r, 16 + Math.sin(a) * r);
    }
    disc(x, '#f4ecff', 16, 16, 10.4);
    disc(x, '#120a22', 17, 16.6, 9.4);
  },
  longshot: (x) => {
    line(x, '#d8b080', 2, 3, 26, 24, 9);
    poly(x, '#eef4fb', 30, 4, 26, 13, 20, 6);
    for (const v of [0, 1, 2]) arc(x, '#8ad06a', 1.8, 4, 27, 10 + v * 6, -1.2, -0.2);
  },
  steady: (x) => {
    arc(x, '#8ad06a', 2.2, 16, 16, 12, 0, 6.3);
    arc(x, '#c8ff9a', 2, 16, 16, 6, 0, 6.3);
    for (const [a, b, c, d] of [
      [16, 1, 16, 8],
      [16, 24, 16, 31],
      [1, 16, 8, 16],
      [24, 16, 31, 16],
    ])
      line(x, '#ffffff', 2, a, b, c, d);
    disc(x, '#ff6a5a', 16, 16, 2.2);
  },
  splitarrow: (x) => {
    line(x, '#d8b080', 2.4, 2, 16, 12, 16);
    for (const y of [5, 16, 27]) {
      line(x, '#d8b080', 2, 12, 16, 24, y);
      poly(x, '#eef4fb', 31, y, 22, y - 4.5, 22, y + 4.5);
    }
  },
  headshot: (x) => {
    disc(x, '#e8e0c8', 18, 14, 9, 8.6);
    poly(x, '#e8e0c8', 13, 19, 23, 19, 22, 28, 14, 28);
    disc(x, '#1a1420', 14.6, 15, 2.4);
    disc(x, '#1a1420', 21.6, 15, 2.4);
    line(x, '#c88a4a', 2.2, 1, 5, 13, 9);
    line(x, '#e05a4a', 3, 1, 5, 5, 6.4);
  },
  deadeye: (x) => {
    x.fillStyle = grad(x, '#ffe27a', '#c86a1a', 8, 24);
    x.beginPath();
    x.moveTo(1, 17);
    x.quadraticCurveTo(15, 3, 31, 13);
    x.quadraticCurveTo(18, 30, 1, 17);
    x.fill();
    disc(x, '#1a1008', 17, 15.5, 5);
    disc(x, '#ffffff', 15, 13.5, 1.6);
    line(x, '#6a3a1a', 3.4, 2, 9, 16, 4, 30, 8);
  },
  trapper: (x) => {
    arc(x, '#8a96a8', 3.4, 16, 20, 12, 3.14, 6.28);
    line(x, '#5a6678', 3.6, 4, 22, 28, 22);
    for (let i = 0; i < 5; i++) {
      const a = 3.5 + i * 0.6,
        c = Math.cos(a),
        s = Math.sin(a);
      poly(x, '#eef4fb', 16 + c * 11 - s * 2, 20 + s * 11 + c * 2, 16 + c * 11 + s * 2, 20 + s * 11 - c * 2, 16 + c * 5, 20 + s * 5);
    }
    disc(x, '#e05a4a', 16, 22, 3);
  },
  companion: (x) => {
    poly(x, '#6a4a30', 13, 13, 2, 3, 5, 15, 12, 20);
    poly(x, '#8a6440', 19, 13, 30, 3, 27, 15, 20, 20);
    poly(x, grad(x, '#e8d8b8', '#8a6440'), 11, 12, 21, 12, 19, 24, 16, 30, 13, 24);
    disc(x, '#7a5434', 16, 9, 5);
    poly(x, '#ffc84a', 14, 10, 18, 10, 16, 15);
    disc(x, '#1a1008', 13.6, 8, 1.1);
    disc(x, '#1a1008', 18.4, 8, 1.1);
  },
  prey: (x) => {
    disc(x, '#c88a4a', 16, 21, 7, 6);
    for (const [a, b] of [
      [6, 14],
      [12, 8],
      [20, 8],
      [26, 14],
    ])
      disc(x, '#e8b878', a, b, 3, 4);
  },
  wildlord: (x) => {
    for (const s of [-1, 1]) {
      const q = (v: number) => 16 + v * s;
      line(x, '#e8dcc0', 3, q(2), 27, q(4), 18, q(11), 12, q(11), 3);
      line(x, '#e8dcc0', 2.4, q(5), 17, q(4), 7);
      line(x, '#e8dcc0', 2.4, q(10), 13, q(15), 8);
    }
    star(x, '#8af06a', 16, 24, 6);
  },
  elemental: (x) => {
    line(x, '#ff8a2a', 2.6, 3, 21, 17, 9);
    line(x, '#a8ecff', 2.6, 6, 25, 20, 13);
    line(x, '#c8b0ff', 2.6, 10, 28, 23, 16);
    poly(x, '#ffffff', 30, 3, 25, 19, 14, 7);
  },
  cut: (x) => poly(x, '#ff5a6a', 16, 2, 23, 16, 16, 30, 9, 16),
  daggers: (x) => {
    blade(x, 9, 20, 27, 3, 2.6);
    line(x, '#c8a050', 3, 6, 15, 13, 22);
    line(x, '#4a3040', 3.2, 4, 25, 8, 20);
    blade(x, 23, 20, 5, 3, 2.6, '#dfe8f4', '#7a8ca4');
    line(x, '#c8a050', 3, 26, 15, 19, 22);
    line(x, '#4a3040', 3.2, 28, 25, 24, 20);
  },
  bow: (x) => {
    line(x, '#e8e0cc', 1.2, 9, 3, 9, 29);
    arc(x, '#6a4020', 4.4, 7, 16, 14, -1.25, 1.25);
    arc(x, '#c88a4a', 2.2, 6.4, 16, 14, -1.2, 1.2);
    line(x, '#d8b080', 2, 3, 16, 26, 16);
    poly(x, '#eef4fb', 31, 16, 24, 11.5, 25.5, 16, 24, 20.5);
    poly(x, '#e05a4a', 1, 12.5, 6, 16, 1, 19.5, 3, 16);
  },
  shade: (x) => {
    for (const [o, c] of [
      [-7, '#3a2a5a'],
      [-3.5, '#6a4aa0'],
      [0, '#c8a8ff'],
    ] as const) {
      disc(x, c, 21 + o, 8, 4);
      poly(x, c, 17 + o, 12, 25 + o, 13, 29 + o, 29, 22 + o, 24, 13 + o, 29);
    }
  },
  roll: (x) => {
    arc(x, '#4a8a3a', 4, 16, 16, 10.5, 0.7, 5.3);
    arc(x, '#a8f07a', 2, 16, 15.4, 10.5, 0.7, 5.3);
    poly(x, '#c8ff9a', 19, 3, 28, 4, 25, 13);
    disc(x, '#e8ffd0', 16, 16, 3.4);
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
  // ---- heavy attacks and talents
  heavy: (x) => {
    line(x, '#7a4a2a', 3.4, 7, 28, 19, 12);
    poly(x, grad(x, '#eef4fb', '#6a7a90'), 11, 7, 20, 2, 29, 14, 20, 19);
    poly(x, '#e0aa3c', 14, 12, 21, 7, 24, 11, 17, 16);
    for (const [a, b] of [
      [3, 14],
      [8, 3],
      [28, 25],
    ])
      star(x, '#ffd86a', a, b, 3.4);
  },
  ray: (x) => {
    line(x, '#7a2ad8', 7, 4, 28, 26, 6);
    line(x, '#e8b8ff', 3, 4, 28, 26, 6);
    poly(x, '#ffffff', 31, 1, 27, 13, 19, 5);
  },
  spirit: (x) => {
    arc(x, '#4a8af0', 2.6, 16, 16, 13, 3.4, 5.4);
    arc(x, '#4a8af0', 2.6, 16, 16, 13, 0.3, 2.3);
    blade(x, 8, 24, 26, 6, 2.8, '#dff6ff', '#6ac0ff');
    line(x, '#a8e4ff', 3, 6, 18, 14, 26);
  },
  thunder: (x) => {
    line(x, '#c86a2a', 2.6, 2, 29, 30, 29);
    bolt(x, 0.62, -9, -2);
    bolt(x, 0.8, 1, -2);
    bolt(x, 0.5, 11, 1);
  },
  volley: (x) => {
    for (const [a, b, k] of [
      [22, 4, 1],
      [27, 13, 0.8],
      [13, 5, 0.8],
      [24, 22, 0.6],
      [6, 9, 0.6],
    ])
      poly(
        x,
        grad(x, '#ffffff', '#5ab8ff', 0, 30),
        a + 3 * k,
        b - 3 * k,
        a + 1 * k,
        b + 5 * k,
        a - 11 * k,
        b + 11 * k,
        a - 5 * k,
        b - 1 * k,
      );
  },
  hole: (x) => {
    disc(x, '#5a1ab0', 16, 16, 14, 13);
    arc(x, '#c86aff', 2.6, 16, 16, 11.5, 0.2, 2.6);
    arc(x, '#f0c8ff', 2.2, 16, 16, 8.6, 3, 5.4);
    disc(x, '#08030f', 16, 16, 6.2);
  },
  weight: (x) => {
    poly(x, grad(x, '#c8d4e2', '#4a586a'), 5, 5, 27, 5, 27, 15, 5, 15);
    line(x, '#8a5a32', 3.6, 16, 15, 16, 30);
    line(x, '#ffb84a', 2, 2, 21, 9, 21);
    line(x, '#ffb84a', 2, 23, 21, 30, 21);
  },
  blood: (x) => {
    poly(x, grad(x, '#ff6a5a', '#8a0e1e'), 16, 2, 25, 17, 24, 25, 16, 30, 8, 25, 7, 17);
    disc(x, '#ffc0b0', 12, 20, 2, 3.4);
  },
  cruel: (x) => {
    for (const o of [0, 8, 16]) line(x, '#e0283a', 3.4, 6 + o, 5, 3 + o, 27);
    line(x, '#ff9a8a', 1.4, 7, 6, 4, 25);
  },
  charger: (x) => {
    for (const y of [8, 15, 22]) line(x, '#ff8a4a', 2.2, 1, y + 3, 11, y + 1);
    blade(x, 9, 22, 30, 7, 3.2);
    line(x, '#e0aa3c', 3, 9, 15, 15, 26);
  },
  bleed: (x) => {
    line(x, '#ffd8c8', 2.4, 4, 9, 28, 5);
    for (const [a, b, r] of [
      [9, 17, 4.4],
      [19, 21, 5.6],
      [26, 13, 3],
    ])
      poly(x, '#d8202e', a, b - r * 1.9, a + r * 0.9, b, a + r * 0.5, b + r, a - r * 0.5, b + r, a - r * 0.9, b);
  },
  duel: (x) => {
    blade(x, 6, 27, 25, 5, 2.4);
    blade(x, 26, 27, 7, 5, 2.4, '#ffd8a0', '#c8862a');
    disc(x, '#ff5a3a', 16, 16, 2.6);
  },
  reaper: (x) => {
    line(x, '#7a5232', 3, 8, 30, 19, 5);
    x.fillStyle = '#d8e2ee';
    x.beginPath();
    x.moveTo(17, 3);
    x.quadraticCurveTo(31, 4, 30, 21);
    x.quadraticCurveTo(26, 10, 16, 9);
    x.fill();
  },
  quake: (x) => {
    poly(x, '#7a5a42', 1, 22, 9, 14, 13, 22, 11, 30, 2, 30);
    poly(x, '#9a7452', 14, 18, 21, 9, 30, 20, 30, 30, 14, 30);
    line(x, '#ffb84a', 2.4, 13, 12, 10, 19, 14, 24, 11, 31);
    disc(x, '#c8a47a', 7, 8, 2.4);
    disc(x, '#c8a47a', 25, 4, 2);
  },
  flurry: (x) => {
    for (const [o, c] of [
      [0, '#6a7a90'],
      [6, '#a8b8cc'],
      [12, '#ffffff'],
    ] as const)
      line(x, c, 2.8, 4 + o, 26 - o * 0.2, 16 + o, 6 - o * 0.2);
  },
  twin: (x) => {
    for (const [o, a, b] of [
      [-5, '#5a4a9a', '#8a7ad8'],
      [5, '#e0e8f2', '#8a98ac'],
    ] as const) {
      disc(x, a, 16 + o, 9, 5);
      poly(x, a, 9 + o, 30, 11 + o, 15, 21 + o, 15, 23 + o, 30);
      line(x, b, 2, 12 + o, 9, 20 + o, 9);
    }
  },
  thorns: (x) => {
    disc(x, '#5a6a80', 16, 16, 8);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      poly(
        x,
        '#d8e2ee',
        16 + Math.cos(a) * 15,
        16 + Math.sin(a) * 15,
        16 + Math.cos(a + 0.4) * 7,
        16 + Math.sin(a + 0.4) * 7,
        16 + Math.cos(a - 0.4) * 7,
        16 + Math.sin(a - 0.4) * 7,
      );
    }
  },
  wind: (x) => {
    for (const [y, r] of [
      [10, 4],
      [18, 5],
      [25, 3],
    ]) {
      line(x, '#a8f0c8', 2.6, 3, y, 21, y);
      arc(x, '#a8f0c8', 2.6, 21, y - r, r, -1.8, 1.57);
    }
  },
  breaker: (x) => {
    poly(x, '#7a90b0', 4, 5, 15, 3, 12, 12, 16, 17, 12, 28, 5, 20);
    poly(x, '#a8bcd8', 18, 3, 28, 5, 27, 20, 16, 29, 20, 17, 16, 12);
    star(x, '#ffd86a', 16, 14, 5);
  },
  wall: (x) => {
    for (let r = 0; r < 4; r++)
      for (let i = -1; i < 3; i++) {
        x.fillStyle = (r + i) % 2 ? '#7a8698' : '#9aa8bc';
        x.fillRect(Math.max(2, 3 + i * 12 + (r % 2) * 6), 4 + r * 6.4, 10, 5);
      }
  },
  pact: (x) => {
    poly(x, grad(x, '#ff7a6a', '#a01028'), 16, 28, 4, 15, 5, 7, 11, 5, 16, 10, 21, 5, 27, 7, 28, 15);
    blade(x, 16, 2, 16, 26, 2);
  },
  bulwark: (x) => {
    poly(x, grad(x, '#cfdcec', '#4a5c7a'), 4, 4, 28, 4, 28, 17, 16, 30, 4, 17);
    poly(x, '#e0aa3c', 14, 7, 18, 7, 18, 11, 23, 11, 23, 15, 18, 15, 18, 24, 14, 24, 14, 15, 9, 15, 9, 11, 14, 11);
  },
  revenge: (x) => {
    disc(x, '#5a1420', 16, 16, 13, 9);
    disc(x, '#ff4a3a', 16, 16, 7);
    disc(x, '#1a0508', 16, 16, 2.4, 6);
    line(x, '#ff9a5a', 2.4, 3, 6, 13, 9);
    line(x, '#ff9a5a', 2.4, 29, 6, 19, 9);
  },
  titan: (x) => {
    poly(x, grad(x, '#e8c88a', '#7a4a22'), 5, 13, 12, 8, 20, 8, 27, 13, 27, 23, 21, 30, 11, 30, 5, 23);
    for (const o of [6, 11.5, 17, 22.5]) {
      x.fillStyle = '#ffe0a8';
      x.fillRect(o, 11, 4.4, 8);
    }
    star(x, '#fff3c0', 16, 4, 4);
  },
  chain: (x) => {
    bolt(x, 0.6, -7, 0);
    for (let i = 0; i < 3; i++) {
      x.strokeStyle = i % 2 ? '#e0a0ff' : '#b070e8';
      x.lineWidth = 2.4;
      x.beginPath();
      x.ellipse(17 + i * 5, 23 - i * 6, 4.4, 2.8, -0.85, 0, 7);
      x.stroke();
    }
  },
  crater: (x) => {
    disc(x, '#3a2a20', 16, 23, 14, 6);
    disc(x, '#ff8a3a', 16, 23, 9, 3.4);
    for (const [a, b, r] of [
      [7, 11, 3.4],
      [16, 5, 4],
      [25, 11, 3],
    ])
      poly(x, '#a8866a', a - r, b, a, b - r, a + r, b, a, b + r);
  },
  moons: (x) => {
    for (let i = 0; i < 5; i++)
      arc(x, ['#2a6af0', '#4aa0ff', '#e0fbff', '#4aa0ff', '#2a6af0'][i], 2.6, 1 + i * 5, 16, 9 - Math.abs(i - 2) * 1.6, -1, 1);
  },
  stormcall: (x) => {
    disc(x, '#5a5a8a', 10, 9, 8, 5);
    disc(x, '#8484b8', 20, 8, 9, 6);
    bolt(x, 0.6, -7, 8);
    bolt(x, 0.6, 5, 8);
  },
  frostblade: (x) => {
    flake(x, '#4aa8e8', 21, 11, 9, 2);
    blade(x, 7, 26, 25, 6, 2.8, '#ffffff', '#8fd8ff');
    line(x, '#4a78b8', 3, 5, 20, 13, 28);
  },
  refund: (x) => {
    arc(x, '#7dff8a', 3, 16, 16, 10.5, 0.6, 5.4);
    poly(x, '#7dff8a', 21, 3, 29, 9, 20, 13);
    line(x, '#ffffff', 2.2, 16, 10, 16, 16, 20, 18);
  },
  lucky: (x) => {
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + 0.785;
      disc(x, i % 2 ? '#4ac85a' : '#7af07a', 16 + Math.cos(a) * 6.4, 14 + Math.sin(a) * 6.4, 5.6);
    }
    line(x, '#2a7a3a', 2.4, 17, 18, 21, 30);
  },
  avatar: (x) => {
    for (let i = 0; i < 9; i++) line(x, '#ffb84a', 2, 16, 15, 16 + Math.cos(i * 0.698 - 1.57) * 15, 15 + Math.sin(i * 0.698 - 1.57) * 15);
    disc(x, '#fff3c0', 16, 10, 5);
    poly(x, '#ffe08a', 8, 30, 11, 16, 21, 16, 24, 30);
  },
  searing: (x) => {
    flame(x, 16, 19, 1.2);
    arc(x, '#ffffff', 2, 16, 18, 6, 0, 7);
    line(x, '#ffffff', 1.8, 16, 9, 16, 14);
    line(x, '#ffffff', 1.8, 16, 22, 16, 27);
  },
  linger: (x) => {
    line(x, '#6a4230', 4.4, 4, 27, 28, 23);
    line(x, '#8a5a3a', 4.4, 4, 23, 28, 28);
    flame(x, 16, 14, 0.95);
  },
  blast: (x) => {
    star(x, '#ff6a1a', 16, 16, 15, 9, 0.62);
    star(x, '#ffc04a', 16, 16, 10.5, 9, 0.6);
    disc(x, '#fff3c0', 16, 16, 4);
  },
  twinball: (x) => {
    flame(x, 16, 13, 0.95);
    flame(x, 7, 23, 0.66);
    flame(x, 25, 23, 0.66);
  },
  firewalk: (x) => {
    flame(x, 7, 24, 0.55);
    flame(x, 15, 20, 0.7);
    flame(x, 25, 14, 0.95);
  },
  wildfire: (x) => {
    for (const [a, b] of [
      [6, 9],
      [26, 9],
      [16, 27],
    ])
      line(x, '#ff8a2a', 2.2, 16, 16, a, b);
    flame(x, 16, 17, 0.85);
    flame(x, 6, 9, 0.5);
    flame(x, 26, 9, 0.5);
    flame(x, 16, 27, 0.4);
  },
  sunburst: (x) => {
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      poly(
        x,
        '#ff9a2a',
        16 + Math.cos(a) * 15,
        16 + Math.sin(a) * 15,
        16 + Math.cos(a + 0.3) * 8,
        16 + Math.sin(a + 0.3) * 8,
        16 + Math.cos(a - 0.3) * 8,
        16 + Math.sin(a - 0.3) * 8,
      );
    }
    disc(x, grad(x, '#fff3b8', '#ffb02a'), 16, 16, 7.4);
  },
  inferno: (x) => {
    flame(x, 9, 20, 1);
    flame(x, 23, 20, 1);
    flame(x, 16, 16, 1.35);
  },
  rain: (x) => {
    for (const [a, b, r] of [
      [10, 19, 5.4],
      [23, 12, 3.8],
      [25, 25, 3],
    ]) {
      line(x, '#ff8a2a', r, a + r * 2, b - r * 2.4, a, b);
      disc(x, '#7a4a38', a, b, r);
      disc(x, '#ffb84a', a - 1, b - 1, r * 0.35);
    }
  },
  sunheart: (x) => {
    star(x, '#ffb02a', 16, 16, 16, 12, 0.72);
    poly(x, grad(x, '#fff3b8', '#ff5a2a'), 16, 26, 7, 16, 8, 10, 12, 8, 16, 12, 20, 8, 24, 10, 25, 16);
  },
  chill: (x) => {
    line(x, '#d8f4ff', 5, 12, 5, 12, 20);
    disc(x, '#d8f4ff', 12, 24, 5.4);
    line(x, '#4aa8f0', 2.4, 12, 16, 12, 23);
    disc(x, '#4aa8f0', 12, 24, 3);
    flake(x, '#8fe4ff', 24, 10, 6, 1.7);
  },
  deep: (x) => {
    poly(x, grad(x, '#eafcff', '#2a7ac8'), 16, 1, 25, 11, 21, 29, 11, 29, 7, 11);
    line(x, '#ffffff', 1.8, 16, 3, 13, 12, 15, 27);
  },
  shatter: (x) => {
    for (const p of [
      [14, 13, 3, 5, 11, 2],
      [18, 12, 21, 1, 30, 7],
      [19, 17, 31, 16, 26, 27],
      [15, 19, 19, 31, 8, 29],
      [12, 16, 1, 21, 3, 12],
    ])
      poly(x, '#a8e4ff', ...p);
    star(x, '#ffffff', 16, 16, 5);
  },
  barrier: (x) => {
    poly(x, grad(x, '#d8f6ff', '#3a8ad0'), 16, 2, 28, 9, 28, 22, 16, 30, 4, 22, 4, 9);
    poly(x, '#1a4a80', 16, 7, 23, 11, 23, 20, 16, 25, 9, 20, 9, 11);
    star(x, '#ffffff', 16, 16, 6);
  },
  echo: (x) => {
    for (const [r, c] of [
      [13, '#2a6ab0'],
      [9, '#5ab0e8'],
      [5, '#c8f0ff'],
    ] as const)
      arc(x, c, 2.2, 16, 16, r, 0, 7);
    disc(x, '#ffffff', 16, 16, 2);
  },
  glacier: (x) => {
    poly(x, '#5a9ad0', 1, 29, 9, 11, 16, 29);
    poly(x, grad(x, '#ffffff', '#6ab8e8'), 8, 29, 19, 3, 31, 29);
    poly(x, '#d8f4ff', 19, 3, 22, 14, 18, 12, 16, 15, 15, 12);
  },
  rime: (x) => {
    poly(x, grad(x, '#b8c4d2', '#5a6878'), 6, 6, 26, 6, 25, 20, 16, 29, 7, 20);
    flake(x, '#dff8ff', 16, 15, 8, 2);
  },
  permafrost: (x) => {
    disc(x, '#3a88c8', 16, 24, 14, 6);
    for (const [a, h] of [
      [8, 14],
      [16, 22],
      [24, 12],
    ])
      poly(x, grad(x, '#ffffff', '#7ac8f0'), a - 3, 25, a, 25 - h, a + 3, 25);
  },
  icicle: (x) => {
    poly(x, grad(x, '#ffffff', '#4aa8f0'), 28, 3, 24, 14, 5, 28, 17, 7);
    line(x, '#ffffff', 1.6, 26, 5, 10, 24);
  },
  refuge: (x) => {
    arc(x, '#8fe4ff', 3, 16, 24, 13, 3.14, 6.28);
    arc(x, '#c8f4ff', 1.8, 16, 24, 9, 3.14, 6.28);
    poly(x, '#ff7a8a', 16, 27, 10, 20, 12, 16, 16, 19, 20, 16, 22, 20);
  },
  absolute: (x) => {
    disc(x, '#1a4a8a', 16, 16, 14.5);
    flake(x, '#ffffff', 16, 16, 12, 2.4);
    disc(x, '#8fe4ff', 16, 16, 3);
  },
  static: (x) => {
    disc(x, '#5a5ad8', 16, 16, 6);
    for (const a of [0.4, 1.9, 3.3, 5])
      line(
        x,
        '#c8d0ff',
        2,
        16 + Math.cos(a) * 6,
        16 + Math.sin(a) * 6,
        16 + Math.cos(a + 0.35) * 10,
        16 + Math.sin(a + 0.35) * 10,
        16 + Math.cos(a) * 15,
        16 + Math.sin(a) * 15,
      );
  },
  fork: (x) => {
    for (const p of [
      [16, 2, 13, 10, 17, 15],
      [17, 15, 9, 20, 11, 24, 5, 30],
      [17, 15, 18, 22, 15, 30],
      [17, 15, 24, 19, 23, 24, 29, 29],
    ])
      line(x, '#b0b8ff', 2.8, ...p);
  },
  pierce: (x) => {
    disc(x, '#6a5a8a', 17, 16, 5, 12);
    line(x, '#e6b8ff', 3, 1, 16, 27, 16);
    poly(x, '#ffffff', 31, 16, 23, 10, 23, 22);
  },
  // ---- shared with gear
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
  portal: (x) => {
    arc(x, grad(x, '#c8ccd8', '#6a7086') as unknown as string, 4, 16, 16, 11.5, 0, 6.3);
    disc(x, grad(x, '#8ae0ff', '#1e5ac0'), 16, 16, 9);
    arc(x, '#e8fbff', 2, 16, 16, 5.6, 0.4, 3.4);
    arc(x, '#e8fbff', 1.8, 16, 16, 2.4, 3.2, 6);
  },
  mirror: (x) => {
    disc(x, grad(x, '#ffe08a', '#a8701e'), 16, 14, 9.6, 11.6);
    disc(x, grad(x, '#e8f2ff', '#7a9ae0'), 16, 14, 6.6, 8.6);
    line(x, '#ffffff', 1.8, 13, 13, 17, 8);
    line(x, '#c88a2a', 3.4, 10, 28, 22, 28);
    line(x, '#c88a2a', 3, 16, 25, 16, 28);
  },
  rune: (x) => {
    poly(x, grad(x, '#c8a0ff', '#5a2aa8'), 16, 2, 27, 11, 23, 28, 9, 28, 5, 11);
    line(x, '#ffffff', 2.6, 13, 23, 13, 9, 20, 13, 13, 17, 20, 23);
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
Object.assign(DRAW, spellIcons({ grad, poly, disc, line, arc, flame, blade, star, flake, bolt }));
/** A dark rim round whatever is in the picture, so it reads on any background. */
function rim(c: HTMLCanvasElement, w: number): HTMLCanvasElement {
  const o = document.createElement('canvas');
  o.width = c.width;
  o.height = c.height;
  const x = o.getContext('2d')!;
  for (let i = 0; i < 16; i++) x.drawImage(c, Math.cos(i * 0.3927) * w, Math.sin(i * 0.3927) * w);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#0e0c12';
  x.fillRect(0, 0, o.width, o.height);
  x.globalCompositeOperation = 'source-over';
  x.drawImage(c, 0, 0);
  return o;
}
const tone = (c: string, k: number) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(
        Math.max(
          0,
          Math.min(255, k < 0 ? parseInt(c.slice(i, i + 2), 16) * (1 + k) : 255 - (255 - parseInt(c.slice(i, i + 2), 16)) * (1 - k)),
        ),
      )
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const orb = (x: X, c: string, r = 11) => {
  disc(x, tone(c, -0.5), 16, 17, r + 0.8);
  disc(x, grad(x, tone(c, 0.35), tone(c, -0.25)), 16, 16, r);
  disc(x, '#ffffff', 16 - r * 0.35, 16 - r * 0.4, r * 0.26, r * 0.18);
};
const shard = (x: X, c: string) => {
  poly(x, grad(x, tone(c, 0.5), c), 17, 2, 24, 13, 20, 30, 15, 30);
  poly(x, grad(x, c, tone(c, -0.45)), 17, 2, 10, 12, 11, 27, 15, 30);
  poly(x, tone(c, 0.7), 17, 4, 17, 20, 14, 12);
};
const sack = (x: X, c: string) => {
  disc(x, tone(c, -0.45), 16, 20, 11, 10);
  disc(x, grad(x, tone(c, 0.2), tone(c, -0.3), 10, 30), 16, 19, 10.5, 9.5);
  poly(x, tone(c, 0.15), 10, 4, 22, 4, 19, 11, 13, 11);
  line(x, '#ffd86a', 2, 12, 11, 20, 11);
};
const plate = (x: X, c: string) => {
  poly(x, tone(c, -0.5), 4, 13, 16, 7, 28, 13, 28, 20, 16, 27, 4, 20);
  poly(x, grad(x, tone(c, 0.45), c, 7, 20), 4, 12, 16, 6, 28, 12, 16, 19);
  line(x, tone(c, -0.3), 1.4, 10, 12, 16, 9, 22, 12, 16, 15, 10, 12);
};
const claw = (x: X, c: string) => {
  x.fillStyle = grad(x, tone(c, 0.55), tone(c, -0.35));
  x.beginPath();
  x.moveTo(6, 27);
  x.bezierCurveTo(4, 14, 14, 5, 27, 3);
  x.bezierCurveTo(22, 12, 21, 19, 18, 28);
  x.closePath();
  x.fill();
  poly(x, tone(c, -0.5), 5, 24, 19, 25, 18, 30, 6, 29);
};
const SHAPE = { orb, shard, sack, plate, claw };
/** Things to sell that deserve more than a tinted shape. */
const GOOD: Record<string, (x: X, c: string) => void> = {
  kronetagg: (x, c) => {
    poly(x, grad(x, tone(c, 0.5), tone(c, -0.35)), 16, 1, 22, 22, 28, 27, 5, 29, 10, 21);
    disc(x, '#ff5a6a', 16, 20, 3);
  },
  lyshatt: (x, c) => {
    poly(x, grad(x, '#f4f0dc', '#a8b8a0', 14, 30), 13, 15, 19, 15, 21, 30, 11, 30);
    x.fillStyle = grad(x, tone(c, 0.5), tone(c, -0.35), 3, 18);
    x.beginPath();
    x.arc(16, 17, 13, Math.PI, 0);
    x.fill();
    for (const [a, b, r] of [
      [11, 12, 2],
      [18, 8, 2.4],
      [23, 14, 1.6],
    ])
      disc(x, '#eaffff', a, b, r);
  },
  moderrot: (x, c) => {
    arc(x, tone(c, -0.35), 6, 16, 17, 9, 0.6, 5.6);
    arc(x, c, 4, 16, 16.5, 9, 0.6, 5.6);
    arc(x, tone(c, 0.3), 3, 17, 17, 3.4, 2, 7);
  },
  fingerbein: (x, c) => {
    line(x, tone(c, -0.4), 7, 9, 24, 23, 9);
    for (const [a, b] of [
      [7, 22],
      [11, 26],
      [21, 6],
      [26, 11],
    ])
      disc(x, tone(c, 0.2), a, b, 4);
    line(x, tone(c, 0.3), 4.5, 9, 24, 23, 9);
  },
  gravmynt: (x, c) => {
    disc(x, tone(c, -0.5), 16, 17, 12);
    disc(x, grad(x, tone(c, 0.4), c), 16, 16, 11.5);
    disc(x, tone(c, -0.3), 16, 16, 8);
    star(x, tone(c, 0.5), 16, 16, 7, 4, 0.4);
  },
  klokkekolv: (x, c) => {
    line(x, tone(c, -0.3), 4, 16, 4, 16, 20);
    line(x, tone(c, 0.3), 1.6, 15, 4, 15, 19);
    orb(x, c, 0.1);
    disc(x, grad(x, tone(c, 0.3), tone(c, -0.45), 15, 30), 16, 22.5, 7.5);
    arc(x, tone(c, 0.1), 2.4, 16, 5, 3, 0, 6.3);
  },
  slagg: (x, c) => {
    poly(x, '#3a2a2a', 4, 20, 9, 8, 19, 4, 28, 13, 27, 25, 14, 29);
    line(x, c, 3, 8, 20, 14, 15, 13, 9);
    line(x, tone(c, 0.5), 2, 14, 15, 22, 18, 21, 25);
    line(x, c, 2, 22, 18, 25, 13);
  },
  smedhjerte: (x, c) => {
    plate(x, c);
    line(x, '#ff8a2a', 2.4, 16, 9, 16, 16);
    line(x, '#ff8a2a', 2.4, 12, 12.5, 20, 12.5);
  },
  skyggetrad: (x, c) => {
    poly(x, '#8a5a30', 7, 4, 25, 4, 25, 8, 7, 8);
    poly(x, '#6a4020', 7, 25, 25, 25, 25, 29, 7, 29);
    poly(x, grad(x, tone(c, 0.2), tone(c, -0.4)), 9, 8, 23, 8, 23, 25, 9, 25);
    for (let i = 0; i < 4; i++) line(x, tone(c, 0.35), 1.2, 9, 12 + i * 4, 23, 10 + i * 4);
  },
  stirrestein: (x, c) => {
    orb(x, c, 12);
    disc(x, '#fff6e8', 16, 16, 8, 5);
    disc(x, '#1a0a1a', 16, 16, 2.6, 4.6);
  },
  pupill: (x, c) => {
    orb(x, '#f4e4e4', 13);
    disc(x, tone(c, 0), 16, 16, 7.5);
    disc(x, '#1a0a12', 16, 16, 3.8);
    disc(x, '#ffffff', 13.5, 13, 1.8);
  },
  mammutspenne: (x, c) => {
    line(x, tone(c, -0.45), 3, 4, 27, 28, 5);
    arc(x, tone(c, -0.3), 5, 16, 16, 9, 0, 6.3);
    arc(x, tone(c, 0.35), 2.4, 16, 15.5, 9, 0, 6.3);
    arc(x, c, 2.4, 13, 16, 4, 0.8, 5.5);
    arc(x, c, 2.4, 19, 16, 4, 3.9, 8.6);
  },
  korallkvist: (x, c) => {
    for (const w of [
      [5, -0.35],
      [3, 0.25],
    ] as const) {
      const q = tone(c, w[1]);
      line(x, q, w[0], 16, 29, 16, 17, 9, 11, 9, 5);
      line(x, q, w[0], 16, 17, 21, 12, 20, 4);
      line(x, q, w[0], 20, 13, 26, 10);
      line(x, q, w[0], 11, 13, 5, 14);
    }
  },
  krakenblekk: (x, c) => {
    sack(x, c);
    disc(x, '#10202c', 16, 20, 4, 5.2);
    poly(x, '#10202c', 12.6, 18, 16, 11, 19.4, 18);
  },
  skarabe: (x, c) => {
    for (const y of [11, 17, 23]) line(x, '#8a6a2a', 2, 4, y + 2, 9, y, 23, y, 28, y + 2);
    disc(x, tone(c, -0.45), 16, 18, 9, 11);
    disc(x, grad(x, tone(c, 0.35), tone(c, -0.2)), 16, 17.5, 8.4, 10.4);
    disc(x, '#ffd86a', 16, 7, 5, 3.6);
    line(x, tone(c, -0.5), 1.5, 16, 10, 16, 28);
  },
  ormeskjell: (x, c) => {
    for (const [a, b] of [
      [16, 9],
      [10, 17],
      [22, 17],
      [16, 25],
    ]) {
      disc(x, tone(c, -0.5), a, b, 7, 6.4);
      disc(x, grad(x, tone(c, 0.5), tone(c, -0.15), b - 6, b + 6), a, b - 1, 6, 5.4);
    }
  },
  tordenfjar: (x, c) => {
    x.fillStyle = grad(x, tone(c, 0.5), tone(c, -0.3));
    x.beginPath();
    x.moveTo(8, 25);
    x.bezierCurveTo(5, 12, 14, 4, 27, 3);
    x.bezierCurveTo(28, 15, 21, 25, 8, 25);
    x.fill();
    line(x, '#ffffff', 1.8, 5, 29, 10, 22, 24, 6);
  },
  lynglass: (x, c) => poly(x, grad(x, '#ffffff', c), 19, 2, 8, 17, 14, 17, 11, 30, 25, 13, 18, 13, 23, 2),
  kongssegl: (x, c) => {
    line(x, '#c8a050', 5, 12, 20, 9, 30);
    line(x, '#c8a050', 5, 20, 20, 23, 30);
    star(x, tone(c, -0.35), 16, 14, 12.5, 11, 0.86);
    disc(x, grad(x, tone(c, 0.25), c), 16, 13.5, 9);
    star(x, tone(c, -0.4), 16, 13.5, 6, 5, 0.45);
  },
  tomkrone: (x, c) => {
    poly(x, grad(x, tone(c, 0.4), tone(c, -0.4)), 3, 9, 10, 16, 16, 4, 22, 16, 29, 9, 26, 27, 6, 27);
    poly(x, '#1a1420', 9, 20, 23, 20, 22, 24, 10, 24);
  },
};
const good = (id: string) => (x: X) => {
  const q = GOODS[id];
  (GOOD[id] ?? SHAPE[q?.shape ?? 'sack'])(x, q?.col ?? '#b08a5a');
};
export function icon(n: string): string {
  const hit = cache.get(n);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = S * FINE;
  const x = c.getContext('2d')!;
  x.scale(FINE, FINE);
  (n.startsWith('good-') ? good(n.slice(5)) : (DRAW[n] ?? DRAW.star))(x);
  const u = rim(c, FINE * 0.9).toDataURL();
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
  const s = still(pipe, it, cls),
    r = paint(pipe.sprite(s.g, ITEM, s.half), ITEM);
  s.done();
  cache.set(k, r);
  return r;
}
/** For use while the game is moving: the picture arrives a few frames later, and the game never waits for it. */
export async function itemIconSoon(pipe: Pipeline, it: Item, cls: Cls): Promise<string> {
  const k = `i${it.id}${it.cls ?? cls}`,
    hit = cache.get(k);
  if (hit) return hit;
  const s = still(pipe, it, cls),
    px = pipe.spriteSoon(s.g, ITEM, s.half);
  s.done();
  const r = await paintSoon(await px, ITEM);
  cache.set(k, r);
  return r;
}

/**
 * Pictures the menus want, made a few at a time so that opening a menu never holds up a frame.
 * What is on the screen goes before what may be wanted later.
 */
const now = new Map<string, () => unknown>(),
  later = new Map<string, () => unknown>(),
  doing = new Set<string>(),
  BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
/** The attributes of an <img>. Until the picture is ready it shows `old`, and pump() fills it in. */
function src(k: string, make: () => Promise<string>, old = BLANK) {
  const hit = cache.get(k);
  if (hit) return `src="${hit}"`;
  later.delete(k);
  if (!doing.has(k)) now.set(k, make);
  return `src="${old}" data-pic="${k}"`;
}
export const itemSrc = (pipe: Pipeline, it: Item, cls: Cls) => src(`i${it.id}${it.cls ?? cls}`, () => itemIconSoon(pipe, it, cls));
/** The last picture of each hero stands in for the next one. */
const worn: Partial<Record<Cls, string>> = {};
export function heroSrc(pipe: Pipeline, cls: Cls, gear: Gear, key: string) {
  const hit = cache.get(key);
  if (hit) worn[cls] = hit;
  return src(key, () => portraitSoon(pipe, cls, gear, key), worn[cls]);
}
/** Make these when there is time. */
export function prepare(pipe: Pipeline, items: Item[], cls: Cls, heroes: [Cls, Gear, string][]) {
  const add = (k: string, f: () => unknown) => {
    if (!cache.has(k) && !doing.has(k) && !now.has(k)) later.set(k, f);
  };
  for (const [c, gear, k] of heroes) add(k, () => portraitSoon(pipe, c, gear, k));
  for (const it of items) add(`i${it.id}${it.cls ?? cls}`, () => itemIconSoon(pipe, it, cls));
  for (const n of Object.keys(DRAW)) add(n, () => icon(n));
}
/** Once a frame: work for a few milliseconds, then let the game go on. */
export function pump(root: HTMLElement) {
  const t = performance.now();
  while (performance.now() - t < 4) {
    const from = now.size ? now : later,
      next = from.entries().next().value;
    if (!next) return;
    const [k, make] = next;
    from.delete(k);
    doing.add(k);
    void Promise.resolve(make())
      .then((u) => {
        for (const m of root.querySelectorAll<HTMLImageElement>('img[data-pic]'))
          if (m.dataset.pic === k) {
            m.src = u as string;
            delete m.dataset.pic;
          }
      })
      .catch(() => {})
      .finally(() => doing.delete(k));
  }
}
function still(pipe: Pipeline, it: Item, cls: Cls) {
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
    g = new THREE.Group();
  m.position.copy(b.center).negate();
  g.add(m);
  if (it.slot === 'sword') {
    const y = pipe.right.clone().add(pipe.up).normalize(),
      z = pipe.view.clone(),
      t = y.clone().cross(z);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(t, y, z));
  } else g.rotation.y = 0.5;
  return {
    g,
    half: b.radius * (it.slot !== 'sword' ? 0.92 : c === 'rogue' ? 0.98 : c === 'archer' ? (L.k === 'crossbow' ? 0.96 : 0.84) : 0.76),
    done() {
      geo.dispose();
      mat.dispose();
    },
  };
}
/** The hero as they look right now, for menus. */
export function portrait(pipe: Pipeline, cls: Cls, gear: Gear, key: string): string {
  const hit = cache.get(key);
  if (hit) return hit;
  const s = pose(cls, gear),
    r = paint(pipe.sprite(s.g, HERO, 1.14), HERO);
  s.done();
  cache.set(key, r);
  return r;
}
async function portraitSoon(pipe: Pipeline, cls: Cls, gear: Gear, key: string): Promise<string> {
  const s = pose(cls, gear),
    px = pipe.spriteSoon(s.g, HERO, 1.14);
  s.done();
  const r = await paintSoon(await px, HERO);
  cache.set(key, r);
  return r;
}
function pose(cls: Cls, gear: Gear) {
  const h = new HeroModel(cls, gear),
    p = new THREE.Vector3(),
    v = new THREE.Vector3();
  for (let i = 0; i < 40; i++) h.update(1 / 30, p, 0.5, v);
  const g = new THREE.Group();
  h.group.position.y -= 0.98;
  g.add(h.group);
  return { g, done: () => h.dispose() };
}
const paint = (px: Uint8Array, n: number) => canvas(px, n).toDataURL();
/** Packing the picture is left to the browser's own threads. */
const paintSoon = (px: Uint8Array, n: number) =>
  new Promise<string>((ok, no) => canvas(px, n).toBlob((b) => (b ? ok(URL.createObjectURL(b)) : no(new Error('no picture')))));
function canvas(px: Uint8Array, n: number) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const x = cv.getContext('2d')!,
    d = x.createImageData(n, n),
    o = d.data;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const s = (j * n + i) * 4,
        t = ((n - 1 - j) * n + i) * 4;
      const a = px[s + 3];
      if (a > 20) {
        // Edges are mixed with nothing, so take that share out again
        const q = 255 / a;
        o[t] = LUM[Math.min(255, Math.round(px[s] * q))];
        o[t + 1] = LUM[Math.min(255, Math.round(px[s + 1] * q))];
        o[t + 2] = LUM[Math.min(255, Math.round(px[s + 2] * q))];
        o[t + 3] = a;
      }
    }
  x.putImageData(d, 0, 0);
  return rim(cv, n / 110);
}
