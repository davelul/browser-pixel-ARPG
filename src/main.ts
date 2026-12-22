import '@fontsource/jersey-15/latin-400.css';
import './style.css';
import { Pipeline } from './engine/pipeline';
import { Game } from './game/game';
import { Sound } from './audio';
import { Hud } from './ui/hud';
import { makeInput } from './ui/input';

const mobile = matchMedia('(pointer: coarse)').matches; const over = document.getElementById('game') as HTMLCanvasElement;
const snd = new Sound(), pipe = new Pipeline(over, mobile), input = makeInput(over, () => snd.unlock()), game = new Game(pipe, input, snd, mobile), hud = new Hud(game);
snd.muted = game.save.mute;

const resize = () => { pipe.resize(); hud.resize(); }; addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250));

/** Step down the costly passes if the device cannot hold its frame rate. */
let slow = 0; const budget = (ms: number) => { if (ms > 200) return; slow = slow * 0.97 + (ms > 22 ? 1 : 0) * 0.03; if (slow > 0.6 && pipe.quality > 0) { pipe.setQuality(pipe.quality - 1); slow = 0; } };

function frame(dt: number) {
  if (input.press.delete('bag') && game.started && game.state !== 'dead') hud.toggle(); if (input.press.delete('esc')) hud.close();
  game.update(dt); game.fx.splat.flush(pipe.renderer, dt); pipe.render(game.scene); hud.update(dt); snd.update();
}
let last = performance.now(); const loop = (now: number) => { const ms = now - last; last = now; if (!document.hidden) { frame(ms / 1000); budget(ms); } requestAnimationFrame(loop); };
document.addEventListener('visibilitychange', () => { last = performance.now(); });

if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) Object.assign(window, { dbg: { game, pipe, input, hud, frame } });
if (!new URLSearchParams(location.search).has('hold')) requestAnimationFrame(loop);
