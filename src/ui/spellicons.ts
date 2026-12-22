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
  return {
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
