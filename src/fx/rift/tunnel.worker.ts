import { Tunnel, type RiftMsg } from './tunnel';

let tunnel: Tunnel | null = null;
addEventListener('message', (e: MessageEvent<RiftMsg>) => {
  const m = e.data;
  if (m.t !== 'init') tunnel?.handle(m);
  else
    try {
      tunnel = new Tunnel(m.canvas, m.calm);
    } catch {
      // The page falls back to a plain curtain
      postMessage('failed');
    }
});
