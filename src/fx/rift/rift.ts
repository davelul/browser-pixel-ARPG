import type { RiftMsg, RGB } from './tunnel';
import { Tunnel } from './tunnel';
import TunnelWorker from './tunnel.worker?worker&inline';

/** Longest side of the picture. It is all glow and speed, so few pixels are enough. */
const SIDE = 1100,
  SIDE_MOBILE = 720;

/**
 * The curtain between two places. Building a place takes the page long enough to be seen, so the picture is made in a
 * worker, which goes on meanwhile. Browsers that cannot draw there get the same picture from the page itself, which
 * stands still for that moment.
 */
export class Rift {
  private send: (m: Exclude<RiftMsg, { t: 'init' }>, own?: Transferable[]) => void = () => {};
  private size = '';
  constructor(
    private canvas: HTMLCanvasElement,
    private mobile: boolean,
  ) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
      plain = () => {
        this.send = () => {};
        document.body.classList.add('norift');
      };
    try {
      if ('transferControlToOffscreen' in canvas && typeof Worker !== 'undefined') {
        const w = new TunnelWorker(),
          off = canvas.transferControlToOffscreen();
        w.onmessage = w.onerror = plain;
        w.postMessage({ t: 'init', canvas: off, calm } satisfies RiftMsg, [off]);
        this.send = (m, own) => w.postMessage(m, own ?? []);
      } else {
        const t = new Tunnel(canvas, calm);
        this.send = (m) => t.handle(m);
      }
    } catch {
      plain();
    }
  }
  open(x: number, y: number, dur: number, from: RGB, to: RGB) {
    const k = Math.min(1, (this.mobile ? SIDE_MOBILE : SIDE) / Math.max(innerWidth, innerHeight)),
      w = Math.max(2, Math.round(innerWidth * k)),
      h = Math.max(2, Math.round(innerHeight * k));
    if (this.size !== `${w}x${h}`) {
      this.size = `${w}x${h}`;
      this.send({ t: 'size', w, h });
    }
    this.canvas.classList.add('on');
    this.send({ t: 'open', x, y, dur, from, to });
  }
  at(x: number, y: number) {
    this.send({ t: 'at', x, y });
  }
  close(x: number, y: number, dur: number) {
    this.send({ t: 'close', x, y, dur });
  }
  off() {
    this.canvas.classList.remove('on');
    this.send({ t: 'off' });
  }
  team(n: number) {
    this.send({ t: 'team', n });
  }
  pic(row: number, col: number, n: number, px: Uint8Array) {
    this.send({ t: 'pic', row, col, n, px });
  }
  ahead(row: number) {
    this.send({ t: 'ahead', row });
  }
}
