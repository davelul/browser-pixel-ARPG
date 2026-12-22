type X = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;
/** The brushes from icons.ts. They come as an argument so the two files don't import each other. */
export interface Brushes {
  grad: (x: X, a: string, b: string, y0?: number, y1?: number) => CanvasGradient;
  poly: (x: X, c: Fill, ...p: number[]) => void;
  disc: (x: X, c: Fill, px: number, py: number, r: number, r2?: number) => void;
  line: (x: X, c: string, w: number, ...p: number[]) => void;
  arc: (x: X, c: string, w: number, px: number, py: number, r: number, a: number, b: number) => void;
  flame: (x: X, px: number, py: number, k: number) => void;
  blade: (x: X, x0: number, y0: number, x1: number, y1: number, w: number, a?: string, b?: string) => void;
  star: (x: X, c: string, px: number, py: number, r: number, n?: number, k?: number) => void;
  flake: (x: X, c: string, px: number, py: number, r: number, w: number) => void;
  bolt: (x: X, k?: number, ox?: number, oy?: number) => void;
}
/** Icons for the abilities in combat/spells.ts and the formulas in combat/fuse.ts, on the same grid of 32. */
export const spellIcons = ({ grad, poly, disc, line, arc, flame, blade, star, flake, bolt }: Brushes): Record<string, (x: X) => void> => {
  const sun = (x: X, px: number, py: number, r: number) => {
      star(x, '#ff8a2a', px, py, r * 1.75, 10, 0.62);
      disc(x, grad(x, '#fff0a8', '#ff9a2a', py - r, py + r), px, py, r);
    },
    cloud = (x: X, c: Fill, y: number) => {
      disc(x, c, 10, y + 2, 7, 5.5);
      disc(x, c, 21, y + 2, 8, 6);
      disc(x, c, 16, y - 2, 7.5, 6.5);
    },
    shard = (x: X, px: number, py: number, w: number, h: number) => {
      poly(x, '#e8fbff', px - w, py, px, py - h, px, py);
      poly(x, '#5ab8ec', px + w, py, px, py - h, px, py);
    },
    spiral = (x: X, a: string, b: string) => {
      for (let i = 0; i < 3; i++) arc(x, i % 2 ? b : a, 2.8 - i * 0.4, 16, 16, 13 - i * 4, i * 1.6, i * 1.6 + 3.7);
    };
  /** An arrow from its tail to its point. */
  const shaft = (x: X, x0: number, y0: number, x1: number, y1: number, k = 1, tip: Fill = '#f2f6fc', wing = '#ffb84a') => {
      const L = Math.hypot(x1 - x0, y1 - y0),
        dx = (x1 - x0) / L,
        dy = (y1 - y0) / L,
        at = (f: number, s: number) => [x0 + dx * f - dy * s, y0 + dy * f + dx * s];
      line(x, '#a87a4a', 2 * k, x0, y0, x1 - dx * 4 * k, y1 - dy * 4 * k);
      for (const s of [-1, 1]) poly(x, wing, ...at(-0.5, 0), ...at(-1.5 * k, 3 * k * s), ...at(3.5 * k, 3 * k * s), ...at(6 * k, 0));
      poly(x, tip, ...at(L + 1, 0), ...at(L - 7 * k, 3.6 * k), ...at(L - 5 * k, 0), ...at(L - 7 * k, -3.6 * k));
    },
    /** A bow with its belly to the upper right. */
    longbow = (x: X, c: string, string = '#e8ecf4') => {
      arc(x, c, 3, 11, 21, 15, -2.35, 0.78);
      line(x, string, 1.1, 0.5, 10.5, 21.5, 31.5);
    },
    skull = (x: X, c: string, px: number, py: number, r: number) => {
      disc(x, c, px, py, r, r * 0.95);
      poly(x, c, px - r * 0.55, py + r * 0.5, px + r * 0.55, py + r * 0.5, px + r * 0.45, py + r * 1.4, px - r * 0.45, py + r * 1.4);
      for (const s of [-1, 1]) disc(x, '#1a0c18', px + s * r * 0.42, py + r * 0.15, r * 0.27, r * 0.33);
    },
    eye = (x: X, c: string, iris: string) => {
      poly(x, c, 1, 16, 9, 8.5, 16, 6.5, 23, 8.5, 31, 16, 23, 23.5, 16, 25.5, 9, 23.5);
      disc(x, iris, 16, 16, 7);
      disc(x, '#120818', 16, 16, 3.2);
      disc(x, '#ffffff', 18.4, 13.4, 1.5);
    },
    BLOOD = '#ff4a72',
    DEEP = '#a01a48';
  return {
    // rogue
    fan: (x) => {
      for (const a of [-1.05, -0.52, 0, 0.52, 1.05])
        blade(x, 16 + Math.sin(a) * 6, 30 - Math.cos(a) * 6, 16 + Math.sin(a) * 27, 30 - Math.cos(a) * 27, 2.3);
      disc(x, DEEP, 16, 29, 4);
    },
    pounce: (x) => {
      arc(x, '#8a5ae0', 2.6, 15, 24, 14, 3.3, 5.6);
      blade(x, 27, 5, 23, 28, 3.6);
      star(x, BLOOD, 22.5, 28, 5, 6, 0.35);
      disc(x, '#c8a8ff', 3, 24, 2.2);
    },
    smoke: (x) => {
      cloud(x, grad(x, '#b49ae0', '#4a3478', 8, 28), 18);
      disc(x, '#20162e', 16, 20, 6);
      line(x, '#c8a878', 1.8, 16, 14, 18, 9, 22, 7);
      star(x, '#ffd86a', 23, 6, 4.6, 5, 0.4);
    },
    venom: (x) => {
      poly(x, '#d8f0dc', 12.5, 3, 19.5, 3, 19.5, 12, 12.5, 12);
      disc(x, '#d8f0dc', 16, 20, 10.5);
      disc(x, grad(x, '#b0ff5a', '#2a9a2a', 14, 29), 16, 21, 8.6, 7.6);
      disc(x, '#eaffc8', 12.5, 19, 1.8);
      disc(x, '#eaffc8', 18.5, 23, 1.3);
      poly(x, '#a8763e', 13.5, 0.5, 18.5, 0.5, 18.5, 5, 13.5, 5);
    },
    hook: (x) => {
      for (let i = 0; i < 4; i++) arc(x, i % 2 ? '#8a94a8' : '#c8d0dc', 1.8, 4 + i * 4, 28 - i * 4, 2.5, 0, 6.3);
      arc(x, '#eef2f8', 3.4, 20, 13, 7.5, -2.2, 2);
      poly(x, '#eef2f8', 14, 21.5, 22, 17, 19, 25);
    },
    rimeknives: (x) => {
      blade(x, 3, 24, 15, 4, 2.8, '#f0fcff', '#5ab8ec');
      blade(x, 10, 29, 23, 7, 3.2, '#f0fcff', '#5ab8ec');
      blade(x, 19, 30, 30, 12, 2.8, '#f0fcff', '#5ab8ec');
      flake(x, '#bfeeff', 26, 5, 4.6, 1.3);
    },
    caltrops: (x) => {
      for (const [px, py, k] of [
        [8, 22, 1],
        [23, 24, 1.1],
        [16, 10, 1.2],
      ]) {
        for (const a of [-1.571, 0.55, 2.6])
          poly(
            x,
            a < 0 ? '#eef2f8' : '#8a94a8',
            px + Math.cos(a) * 8 * k,
            py + Math.sin(a) * 8 * k,
            px - Math.sin(a) * 2.2,
            py + Math.cos(a) * 2.2,
            px + Math.sin(a) * 2.2,
            py - Math.cos(a) * 2.2,
          );
        disc(x, BLOOD, px + 0.4, py - 7.5 * k, 1.4);
      }
    },
    firebombs: (x) => {
      for (const [px, py] of [
        [8, 23],
        [24, 23],
        [16, 15],
      ]) {
        flame(x, px + 1, py - 7, 0.5);
        disc(x, '#2a2230', px, py, 6);
        disc(x, '#7a6a80', px - 2, py - 2, 1.7);
      }
    },
    stormstep: (x) => {
      line(x, '#6a7aff', 5, 2, 28, 10, 12, 17, 23, 29, 4);
      line(x, '#e8ecff', 2.2, 2, 28, 10, 12, 17, 23, 29, 4);
      star(x, '#ffffff', 10, 12, 4, 4, 0.3);
      star(x, '#ffffff', 17, 23, 4, 4, 0.3);
    },
    double: (x) => {
      for (const [o, c] of [
        [6, '#5a3a9a'],
        [-5, '#e0ccff'],
      ] as const) {
        disc(x, c, 16 + o, 8.5, 5);
        poly(x, c, 8.5 + o, 30, 10 + o, 17, 16 + o, 14, 22 + o, 17, 23.5 + o, 30);
      }
      disc(x, '#1a0c28', 9.4, 9, 1);
      disc(x, '#1a0c28', 13, 9, 1);
    },
    deathmark: (x) => {
      arc(x, BLOOD, 2, 16, 16, 13, 0, 6.3);
      for (let i = 0; i < 4; i++)
        line(
          x,
          BLOOD,
          2.4,
          16 + Math.sin(i * 1.571) * 15.5,
          16 + Math.cos(i * 1.571) * 15.5,
          16 + Math.sin(i * 1.571) * 10.5,
          16 + Math.cos(i * 1.571) * 10.5,
        );
      skull(x, '#ffe8ee', 16, 14, 7);
    },
    chakram: (x) => {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        poly(
          x,
          i % 2 ? '#f0f4fa' : '#b8c0d0',
          16 + Math.cos(a) * 9,
          16 + Math.sin(a) * 9,
          16 + Math.cos(a + 0.25) * 16,
          16 + Math.sin(a + 0.25) * 16,
          16 + Math.cos(a + 0.95) * 9,
          16 + Math.sin(a + 0.95) * 9,
        );
      }
      arc(x, '#8a94a8', 3.6, 16, 16, 7.8, 0, 6.3);
      arc(x, BLOOD, 1.2, 16, 16, 7.8, 0, 6.3);
    },
    tripwire: (x) => {
      for (const px of [5, 27]) {
        line(x, '#7a5a3a', 3, px, 13, px, 30);
        poly(x, '#c8d4ff', px, 2, px + 4, 8, px, 14, px - 4, 8);
      }
      line(x, '#6a7aff', 4, 7, 11, 12, 16, 16, 9, 20, 15, 25, 10);
      line(x, '#f0f2ff', 1.6, 7, 11, 12, 16, 16, 9, 20, 15, 25, 10);
    },
    phantoms: (x) => {
      arc(x, '#6a3ab8', 1.6, 16, 16, 9, 0, 6.3);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047;
        blade(x, 16 + Math.cos(a) * 5, 16 + Math.sin(a) * 5, 16 + Math.cos(a) * 15.5, 16 + Math.sin(a) * 15.5, 2, '#f0e4ff', '#a070f0');
      }
    },
    emberblades: (x) => {
      flame(x, 9, 15, 0.8);
      flame(x, 23, 15, 0.8);
      blade(x, 25, 29, 6, 4, 2.7, '#fff0b8', '#ff9a3a');
      blade(x, 7, 29, 26, 4, 2.7, '#fff0b8', '#ff9a3a');
    },
    thousand: (x) => {
      for (const [a, b, c, d, w] of [
        [2, 9, 30, 19, 2],
        [5, 29, 25, 2, 2.4],
        [2, 22, 30, 7, 2],
        [11, 2, 22, 30, 1.7],
      ])
        poly(x, w > 2.2 ? '#fff0f4' : BLOOD, a, b, (a + c) / 2 + w, (b + d) / 2 + w, c, d, (a + c) / 2 - w, (b + d) / 2 - w);
      star(x, '#ffffff', 16, 15, 7, 4, 0.25);
    },
    nightfall: (x) => {
      disc(x, grad(x, '#5a34a8', '#1a0c38'), 16, 16, 15);
      disc(x, '#e8d8ff', 13, 14, 8.5);
      disc(x, '#3a2078', 17.5, 11.5, 7.6);
      for (const [a, b, r] of [
        [24, 9, 2.8],
        [22, 23, 2.2],
        [27, 17, 1.6],
      ])
        star(x, '#ffffff', a, b, r, 4, 0.3);
    },
    execution: (x) => {
      star(x, DEEP, 16, 23, 14, 9, 0.45);
      blade(x, 16, 0.5, 16, 28, 4.6);
      line(x, '#ffd05a', 3, 9, 7, 23, 7);
      disc(x, BLOOD, 16, 7, 2.6);
    },
    // archer
    skewer: (x) => {
      for (const o of [0, 6, 12]) arc(x, '#ffd890', 1.5, 7 + o, 25 - o, 6, -1.9, 0.35);
      shaft(x, 3, 29, 29, 3, 1.35);
    },
    multishot: (x) => {
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9])
        shaft(x, 16 + Math.sin(a) * 7, 32 - Math.cos(a) * 7, 16 + Math.sin(a) * 29, 32 - Math.cos(a) * 29, 0.78);
    },
    snare: (x) => {
      arc(x, '#aab4c4', 3, 16, 20, 12, 3.3, 6.12);
      arc(x, '#7a8498', 3, 16, 20, 12, 0.1, 3.04);
      for (let i = 0; i < 6; i++) {
        const a = 3.55 + i * 0.44;
        poly(
          x,
          '#f2f6fc',
          16 + Math.cos(a - 0.14) * 11,
          20 + Math.sin(a - 0.14) * 11,
          16 + Math.cos(a) * 5.5,
          20 + Math.sin(a) * 5.5,
          16 + Math.cos(a + 0.14) * 11,
          20 + Math.sin(a + 0.14) * 11,
        );
      }
      disc(x, '#ffb84a', 16, 21, 3.4, 2.4);
    },
    firearrow: (x) => {
      flame(x, 22, 12, 1.05);
      shaft(x, 3, 29, 25, 7, 1.15, '#fff0b8', '#ff7a2a');
    },
    frostarrow: (x) => {
      flake(x, '#8ad8ff', 21, 11, 10.5, 2);
      shaft(x, 3, 29, 26, 6, 1.15, '#f0fcff', '#5ab8ec');
    },
    arrowrain: (x) => {
      arc(x, '#ffb84a', 1.6, 16, 31, 13, 3.4, 6.02);
      shaft(x, 9, 2, 5, 22, 0.85);
      shaft(x, 19, 4, 15, 27, 1);
      shaft(x, 29, 1, 25, 21, 0.85);
    },
    hopshot: (x) => {
      arc(x, '#8ae89a', 2.8, 12, 22, 9.5, 3.4, 5.9);
      poly(x, '#8ae89a', 0, 18, 7, 20, 1.5, 26);
      shaft(x, 13, 12, 30, 5, 0.85);
      shaft(x, 15, 19, 31, 15, 0.85);
      shaft(x, 15, 26, 31, 26, 0.85);
    },
    thunderarrow: (x) => {
      bolt(x, 0.85, 5, -2);
      shaft(x, 3, 29, 24, 9, 1.15, '#f0f2ff', '#7a8aff');
    },
    falcon: (x) => {
      poly(x, '#8a78e8', 16, 12, 2, 3, 0, 9, 4, 12, 3, 16, 8, 17, 9, 20, 16, 20);
      poly(x, '#b8a8ff', 16, 12, 30, 3, 32, 9, 28, 12, 29, 16, 24, 17, 23, 20, 16, 20);
      poly(x, '#efe8ff', 11.5, 13, 16, 6, 20.5, 13, 18.5, 23, 22, 30, 16, 27, 10, 30, 13.5, 23);
      poly(x, '#ffc04a', 14, 8, 18, 8, 16, 12);
    },
    bramble: (x) => {
      arc(x, '#6a5ac0', 3.4, 10, 30, 14, 3.5, 5.9);
      arc(x, '#a898ff', 3.2, 22, 30, 14, 3.5, 5.9);
      arc(x, '#d8ccff', 3, 16, 32, 18, 4.2, 5.3);
      for (const [a, b, c, d] of [
        [3, 18, -3, -5],
        [11, 16, 1, -7],
        [21, 15, 1, -7],
        [29, 18, 3, -5],
        [16, 14, 0, -8],
      ])
        poly(x, '#f4f0ff', a - 2, b, a + c, b + d, a + 2, b);
    },
    huntmark: (x) => {
      eye(x, '#e8e0ff', '#8a6af0');
      for (const s of [-1, 1]) {
        line(x, '#c8b8ff', 2, 16 + s * 6, 1.5, 16 + s * 14.5, 1.5, 16 + s * 14.5, 7);
        line(x, '#c8b8ff', 2, 16 + s * 6, 30.5, 16 + s * 14.5, 30.5, 16 + s * 14.5, 25);
      }
    },
    ricochet: (x) => {
      line(x, '#ffd890', 1.8, 2, 27, 11, 5, 19, 26);
      shaft(x, 19, 26, 29, 4, 1.05);
      star(x, '#ffffff', 11, 5, 5, 5, 0.35);
      star(x, '#ffffff', 19, 27, 5, 5, 0.35);
    },
    frostmine: (x) => {
      for (const a of [-1.25, -0.62, 0, 0.62, 1.25])
        poly(
          x,
          a ? '#7cc8f0' : '#e8fbff',
          16 + Math.sin(a) * 17,
          25 - Math.cos(a) * 23,
          16 + Math.cos(a) * 3.4,
          25 + Math.sin(a) * 3.4,
          16 - Math.cos(a) * 3.4,
          25 - Math.sin(a) * 3.4,
        );
      disc(x, '#3a4a68', 16, 26, 10, 4.6);
      disc(x, '#aef0ff', 16, 25, 4, 2.4);
    },
    stormbow: (x) => {
      longbow(x, '#7a8aff', '#f0f2ff');
      bolt(x, 0.75, 4, -3);
    },
    arrowstorm: (x) => {
      for (const [a, b] of [
        [0, 11],
        [5, 19],
        [1, 27],
      ]) {
        flame(x, a + 21, b - 3, 0.5);
        shaft(x, a + 1, b, a + 25, b - 5, 0.9, '#fff0b8', '#ff7a2a');
      }
    },
    skyfall: (x) => {
      star(x, '#c8761e', 16, 28, 11, 9, 0.5);
      shaft(x, 16, 0, 16, 29, 1.9, '#fff6d8', '#ffc04a');
      shaft(x, 5, 1, 5, 17, 0.8);
      shaft(x, 27, 1, 27, 17, 0.8);
    },
    sunbow: (x) => {
      sun(x, 20, 12, 6.4);
      longbow(x, '#ffb03a', '#fff0b8');
      shaft(x, 5, 27, 24, 8, 1, '#ffffff', '#ff7a2a');
    },
    wildhunt: (x) => {
      disc(x, '#dcd0ff', 16, 13, 12);
      for (const [px, c] of [
        [6, '#4a3a98'],
        [26, '#4a3a98'],
        [16, '#1e1440'],
      ] as const) {
        poly(x, c, px - 5, 31, px - 3.5, 18, px, 11, px + 3.5, 18, px + 5, 31);
        disc(x, '#a8f0ff', px - 1.2, 18, 0.9);
        disc(x, '#a8f0ff', px + 1.2, 18, 0.9);
      }
    },
    // knight
    parry: (x) => {
      blade(x, 5, 27, 27, 5, 2.6);
      blade(x, 27, 27, 5, 5, 2.6, '#ffe8b0', '#c89a4a');
      star(x, '#fff6d8', 16, 16, 8, 4, 0.25);
    },
    icebreaker: (x) => {
      shard(x, 6, 29, 4, 10);
      shard(x, 25, 29, 4.5, 15);
      shard(x, 15, 29, 6, 25);
    },
    flamewheel: (x) => {
      arc(x, '#ff8a2a', 2.2, 16, 16, 10.5, 0, 6.3);
      flame(x, 16, 7.5, 0.68);
      flame(x, 7.5, 23, 0.68);
      flame(x, 24.5, 23, 0.68);
    },
    shadowstep: (x) => {
      for (const [o, c] of [
        [-8, '#3a2068'],
        [-1, '#6a3ab8'],
        [6, '#d8b8ff'],
      ] as const) {
        disc(x, c, 15 + o, 8, 3.6);
        poly(x, c, 11 + o, 13, 19 + o, 13, 22 + o, 28, 16 + o, 22, 9 + o, 28);
      }
    },
    cyclone: (x) => {
      for (const [y, r, c] of [
        [6, 12, '#d8ecff'],
        [12, 9.5, '#9ac4ec'],
        [18, 7, '#d8ecff'],
        [23, 4.6, '#9ac4ec'],
        [28, 2.4, '#d8ecff'],
      ] as const)
        disc(x, c, 16 + Math.sin(y) * 1.6, y, r, 3);
      bolt(x, 0.42, 9, 5);
    },
    banner: (x) => {
      line(x, '#a8743a', 2.8, 8, 3, 8, 30);
      poly(x, grad(x, '#e8404a', '#8a1424'), 9, 4, 29, 7, 24, 13, 29, 20, 9, 19);
      star(x, '#ffd86a', 17, 12, 4.6, 5, 0.45);
    },
    swordrain: (x) => {
      blade(x, 7, 2, 7, 21, 2.2);
      blade(x, 25, 5, 25, 25, 2.2);
      blade(x, 16, 4, 16, 30, 2.8, '#fff6d8', '#d8a84a');
    },
    bloodrite: (x) => {
      x.fillStyle = grad(x, '#ff5a5a', '#8a0a1a');
      x.beginPath();
      x.moveTo(16, 2);
      x.bezierCurveTo(22, 11, 27, 16, 27, 21);
      x.arc(16, 20, 11, 0.1, 3.04);
      x.bezierCurveTo(5, 16, 10, 11, 16, 2);
      x.fill();
      line(x, '#ffd8c8', 2.4, 16, 12, 16, 27);
      line(x, '#ffd8c8', 2.4, 10.5, 17, 21.5, 17);
    },
    fissure: (x) => {
      poly(x, '#5a4438', 1, 14, 31, 14, 31, 30, 1, 30);
      poly(x, '#ff6a1a', 15, 12, 19, 18, 14, 22, 20, 30, 10, 30, 8, 22, 13, 18, 10, 12);
      poly(x, '#ffe08a', 13.5, 14, 15.5, 18, 11.5, 22, 15.5, 30, 12, 30, 10, 22, 13.6, 18);
      poly(x, '#8a6a58', 4, 3, 9, 2, 10, 8, 5, 9);
      poly(x, '#8a6a58', 21, 4, 27, 6, 25, 11, 20, 10);
    },
    sunshield: (x) => {
      sun(x, 16, 15, 7.5);
      x.globalCompositeOperation = 'destination-over';
      poly(x, grad(x, '#8ac4ff', '#2a5aa8'), 3, 4, 16, 1, 29, 4, 28, 19, 16, 31, 4, 19);
      x.globalCompositeOperation = 'source-over';
    },
    einherjar: (x) => {
      for (const y of [7, 16, 25]) {
        line(x, '#ffb84a', 1.6, 1, y, 9, y);
        blade(x, 8 + (y === 16 ? 3 : 0), y, 28 + (y === 16 ? 3 : 0), y, 2.7, '#fffbe8', '#ffd05a');
      }
    },
    ragnarok: (x) => {
      flame(x, 16, 18, 1.35);
      poly(x, '#2a1418', 8, 17, 3, 6, 11, 11, 21, 11, 29, 6, 24, 17, 20, 27, 12, 27);
      poly(x, '#ffe08a', 10, 17, 14.5, 19, 11, 21);
      poly(x, '#ffe08a', 22, 17, 17.5, 19, 21, 21);
    },
    // mage
    firewall: (x) => {
      flame(x, 6, 20, 0.95);
      flame(x, 26, 20, 0.95);
      flame(x, 16, 17, 1.25);
      line(x, '#7a2a14', 2.6, 2, 29.5, 30, 29.5);
    },
    balllight: (x) => {
      disc(x, '#3a4ac8', 16, 16, 9.5);
      disc(x, '#b8c8ff', 16, 16, 6);
      disc(x, '#ffffff', 16, 16, 3);
      for (const a of [0.3, 1.9, 3.4, 5]) {
        const c = Math.cos(a),
          s = Math.sin(a);
        line(x, '#c8d4ff', 1.8, 16 + c * 8, 16 + s * 8, 16 + c * 11 - s * 2.4, 16 + s * 11 + c * 2.4, 16 + c * 15, 16 + s * 15);
      }
    },
    comet: (x) => {
      line(x, '#8ac8ec', 3, 30, 4, 18, 14);
      line(x, '#c8ecff', 2, 30, 12, 22, 18);
      disc(x, grad(x, '#ffffff', '#7ab4e0', 8, 30), 12.5, 19, 10.5);
      arc(x, '#5a9acc', 1.8, 12.5, 19, 6, 0.4, 2);
      flake(x, '#ffffff', 25, 26, 4, 1.4);
    },
    siphon: (x) => {
      line(x, '#ff5a9a', 2.4, 3, 5, 9, 9, 8, 14, 16, 17);
      line(x, '#ff9ac4', 2.4, 29, 5, 24, 11, 25, 15, 16, 17);
      line(x, '#d83a7a', 2.4, 4, 28, 9, 23, 16, 17);
      x.fillStyle = grad(x, '#ff8ab8', '#b01a5a', 10, 28);
      x.beginPath();
      x.moveTo(17, 28);
      x.bezierCurveTo(5, 19, 9, 10, 17, 15);
      x.bezierCurveTo(25, 10, 29, 19, 17, 28);
      x.fill();
    },
    totem: (x) => {
      poly(x, grad(x, '#a8a4b8', '#4a4658'), 10, 4, 20, 2, 24, 28, 7, 29);
      line(x, '#c88aff', 2.2, 15.5, 8, 15.5, 23);
      line(x, '#c88aff', 2.2, 15.5, 11, 20, 14.5, 15.5, 18);
      line(x, '#6a4a38', 2.4, 3, 30, 29, 30);
    },
    rimeguard: (x) => {
      poly(x, grad(x, '#e8fbff', '#3a8ac8'), 4, 5, 16, 2, 28, 5, 27, 19, 16, 30, 5, 19);
      flake(x, '#1a4a78', 16, 15, 8, 2);
    },
    starswarm: (x) => {
      arc(x, '#7a4ac8', 1.6, 16, 16, 10.5, 0, 6.3);
      for (let i = 0; i < 6; i++)
        star(x, i % 2 ? '#ffffff' : '#d89aff', 16 + Math.cos(i * 1.047) * 10.5, 16 + Math.sin(i * 1.047) * 10.5, 5, 4, 0.3);
      star(x, '#f0d0ff', 16, 16, 5, 4, 0.3);
    },
    breath: (x) => {
      poly(x, '#c8321a', 6, 16, 31, 2, 28, 12, 31, 17, 27, 21, 31, 30);
      poly(x, '#ff8a2a', 8, 16, 28, 6, 25, 14, 28, 18, 25, 20, 28, 26);
      poly(x, '#ffe08a', 9, 16, 22, 11, 20, 16, 22, 21);
      disc(x, '#5a2ab8', 6, 16, 4.6);
    },
    tempest: (x) => {
      bolt(x, 0.62, -6, 7);
      bolt(x, 0.62, 6, 7);
      cloud(x, grad(x, '#8a94b4', '#363c58', 2, 18), 9);
    },
    rewind: (x) => {
      arc(x, '#c89aff', 3, 16, 17, 11, -1.1, 4.1);
      poly(x, '#c89aff', 4, 3, 14, 4, 7, 12);
      line(x, '#ffffff', 2.4, 16, 10, 16, 17, 21, 20);
    },
    winter: (x) => {
      disc(x, grad(x, '#3a6ab8', '#0e1e48'), 16, 16, 15);
      flake(x, '#e8fbff', 16, 16, 12, 2.4);
      disc(x, '#ffffff', 16, 16, 2.4);
    },
    sunfall: (x) => {
      sun(x, 16, 11, 7);
      line(x, '#7a2a14', 2.6, 3, 29, 29, 29);
      line(x, '#ffb84a', 2, 7, 21, 5, 27);
      line(x, '#ffb84a', 2, 25, 21, 27, 27);
      line(x, '#ffb84a', 2, 16, 23, 16, 27);
    },
    // formulas
    fuse_steam: (x) => {
      flame(x, 16, 22, 0.95);
      cloud(x, grad(x, '#ffffff', '#b4b8c8', 0, 16), 8);
    },
    fuse_plasma: (x) => {
      disc(x, '#7a1a9a', 16, 16, 14);
      disc(x, '#ff6ad8', 16, 16, 9.5);
      bolt(x, 0.85);
    },
    fuse_volcano: (x) => {
      poly(x, grad(x, '#7a5a50', '#3a2420', 12, 30), 1, 30, 11, 13, 21, 13, 31, 30);
      flame(x, 16, 10, 0.85);
      line(x, '#ff6a1a', 2.4, 14, 14, 12, 21, 15, 29);
      line(x, '#ffb84a', 2, 19, 14, 21, 22);
    },
    fuse_phoenix: (x) => {
      poly(x, '#ff7a1a', 16, 12, 1, 4, 5, 14, 3, 17, 10, 20, 16, 30, 22, 20, 29, 17, 27, 14, 31, 4);
      poly(x, '#ffd05a', 16, 14, 7, 9, 10, 16, 16, 25, 22, 16, 25, 9);
      disc(x, '#fff0b8', 16, 10, 3.6);
    },
    fuse_conduct: (x) => {
      flake(x, '#8ad4ff', 16, 16, 14, 2.4);
      bolt(x, 0.8);
    },
    fuse_glacier: (x) => {
      shard(x, 8, 28, 6, 17);
      shard(x, 24, 28, 6, 14);
      shard(x, 16, 28, 7, 26);
      line(x, '#6a7a8a', 3, 2, 29, 30, 29);
    },
    fuse_stasis: (x) => {
      arc(x, '#b8b0ff', 2, 16, 16, 13.5, 0, 6.3);
      poly(x, '#e8e4ff', 9, 7, 23, 7, 16, 16);
      poly(x, '#8a7aec', 9, 25, 23, 25, 16, 16);
    },
    fuse_hammer: (x) => {
      bolt(x, 0.7, 8, 5);
      line(x, '#8a5a32', 3.4, 13, 14, 13, 30);
      poly(x, grad(x, '#dfe8f4', '#5a6a80', 3, 16), 2, 3, 24, 3, 24, 15, 2, 15);
    },
    fuse_singular: (x) => {
      spiral(x, '#8a5aff', '#e0b8ff');
      disc(x, '#0a0414', 16, 16, 4);
    },
    fuse_wraiths: (x) => {
      for (const [px, c] of [
        [8, '#7a6aa8'],
        [24, '#7a6aa8'],
        [16, '#efe8ff'],
      ] as const) {
        disc(x, c, px, 12, 6, 8);
        poly(x, c, px - 6, 12, px + 6, 12, px + 6, 28, px + 2, 24, px - 1, 29, px - 6, 25);
        disc(x, '#1a1228', px - 2.2, 12, 1.4, 2);
        disc(x, '#1a1228', px + 2.2, 12, 1.4, 2);
      }
    },
    fuse_none: (x) => {
      arc(x, '#5a6070', 2, 16, 16, 12.5, 0, 6.3);
      arc(x, '#8a90a0', 3, 16, 12.5, 4.6, 3.3, 7.3);
      line(x, '#8a90a0', 3, 17.5, 16, 16, 19.5);
      disc(x, '#8a90a0', 16, 24, 1.9);
    },
    // elements
    el_phys: (x) => blade(x, 6, 26, 26, 6, 3.4),
    el_fire: (x) => flame(x, 16, 18, 1.35),
    el_ice: (x) => flake(x, '#8ad8ff', 16, 16, 13, 3),
    el_arc: (x) => bolt(x, 1.05),
    el_arcane: (x) => {
      disc(x, '#d8a8ff', 15, 16, 12);
      x.globalCompositeOperation = 'destination-out';
      disc(x, '#000', 21, 12, 10);
      x.globalCompositeOperation = 'source-over';
      star(x, '#ffffff', 23, 12, 5, 4, 0.3);
    },
  };
};
