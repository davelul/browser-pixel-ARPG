import './style.css';
import './ui/title.css';
import { Sound } from './audio';
import { Pipeline } from './engine/pipeline';
import { Game } from './game/game';
import { store } from './game/items';
import { Rift } from './fx/rift/rift';
import { Net } from './net';
import { $, Hud, UI_FONT } from './ui/hud';
import { makeInput } from './ui/input';
import { Menus } from './ui/menus';
import type { MapDef } from './world/maps';

const query = new URLSearchParams(location.search),
  mobile = matchMedia('(pointer: coarse)').matches,
  stage = $<HTMLCanvasElement>('#game');
const snd = new Sound(mobile),
  pipe = new Pipeline(stage, mobile),
  input = makeInput(stage, () => snd.unlock()),
  game = new Game(pipe, input, snd, mobile, new Rift($<HTMLCanvasElement>('#rift'), mobile)),
  net = new Net(game),
  hud = new Hud(game),
  menus = new Menus(game, hud, net);

game.onEvent = (e, d) => {
  hud.event(e, d);
  switch (e) {
    case 'cine':
      document.body.classList.toggle('cine', d as boolean);
      break;
    case 'card':
      hud.card(d as Parameters<Hud['card']>[0]);
      break;
    case 'spot':
      menus.spot(d as Parameters<Menus['spot']>[0]);
      break;
    case 'results':
      menus.results(d as Parameters<Menus['results']>[0]);
      break;
    case 'lost':
      menus.lost();
      break;
    case 'loading':
      $('#fade span').textContent = (d as MapDef).name;
      $('#fade').className = 'text';
      document.body.classList.add('away');
      break;
    case 'map':
      $('#fade').className = '';
      document.body.classList.remove('away');
      menus.arrived((d as MapDef).id);
      hud.keys();
      last = performance.now();
      break;
  }
};
input.onMode = () => hud.keys();

const resize = () => {
  pipe.resize();
  hud.resize();
};
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 250));

/**
 * Step down the costly passes if the device cannot hold its frame rate. If two steps make no
 * difference the browser itself is capping the rate (battery saver), so the picture goes back up.
 */
const auto = { slow: 0, ms: 16, before: 0, flat: 0, steps: 0, off: false, start: { q: 0, r: 0 } };
/** Very long frames in a row. One alone is a hiccup, many are a computer that cannot keep up. */
let stuck = 0;
/** Share of the latest frames that were slow, whatever the settings are. */
let tired = 0;
/** A PC often has a fast graphics card that the browser does not use. If the game runs badly on the other one, tell the player once. */
function advise(ms: number) {
  const seen = game.save.seen;
  if (seen.chip || mobile || pipe.chip.kind === 'other' || game.cine.on) return;
  tired = tired * 0.985 + (ms > 30 ? 0.015 : 0);
  if (tired < 0.7 || !menus.offerChip()) return;
  seen.chip = true;
  store(game.save);
}
function budget(ms: number) {
  const o = game.save.opts;
  stuck = ms > 160 ? stuck + 1 : 0;
  if ((ms > 160 && stuck < 5) || auto.off || game.save.seen.quality || game.cine.on) return;
  auto.ms += (ms - auto.ms) * 0.02;
  auto.slow = auto.slow * 0.98 + (ms > 23 ? 1 : 0) * 0.02;
  if (auto.slow < 0.6 || (o.quality === 0 && o.res === 0)) return;
  if (!auto.steps) auto.start = { q: o.quality, r: o.res };
  else {
    auto.flat = auto.ms > auto.before * 0.93 ? auto.flat + 1 : 0;
    if (auto.flat >= 2) {
      o.quality = auto.start.q;
      o.res = auto.start.r;
      auto.off = true;
      game.settings();
      return;
    }
  }
  auto.before = auto.ms;
  auto.steps++;
  auto.slow = 0;
  // The finest light goes first, then sharpness down to a level few would notice, then the rest
  if (o.quality > 1 || (o.quality > 0 && o.res < 2) || o.res === 0) o.quality--;
  else o.res--;
  game.settings();
}

/**
 * Browsers report frame times in uneven steps even when the screen updates evenly, and moving by those numbers looks
 * like tiny stutters. Movement uses the usual frame time instead, and any difference is paid back a little at a time.
 */
const pace = { log: new Array<number>(9).fill(16.7), i: 0, owed: 0 };
function steady(ms: number) {
  pace.log[pace.i++ % pace.log.length] = ms;
  const usual = [...pace.log].sort((a, b) => a - b)[pace.log.length >> 1];
  // A real stall, or a frame rate that just changed: follow the clock.
  if (ms > usual * 1.6 || ms < usual * 0.4) {
    pace.owed = 0;
    return ms;
  }
  pace.owed += ms - usual;
  const pay = pace.owed * 0.1;
  pace.owed -= pay;
  return usual + pay;
}

let last = performance.now();
function frame(dt: number, draw = true) {
  menus.update(dt);
  game.update(dt);
  // Behind the curtain there is nothing to draw, and all the time goes to building the next place
  if (draw && !game.passage.hidden) {
    game.fx.splat.flush(pipe.renderer, dt);
    pipe.render(game.scene);
    hud.update(dt);
  }
  snd.muffled = menus.cur === 'pause' || menus.cur === 'lost';
  snd.update();
}
const loop = (now: number) => {
  const ms = now - last;
  last = now;
  if (!document.hidden) {
    frame(steady(Math.min(ms, 250)) / 1000);
    budget(ms);
    advise(ms);
  }
  requestAnimationFrame(loop);
};

// Browsers stop animation frames in hidden tabs. A host must keep the world going for the others.
let ticker: Worker | null = null;
function background() {
  if (document.hidden && net.host && game.coop && !ticker) {
    try {
      ticker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' })));
      let t = performance.now();
      ticker.onmessage = () => {
        const now = performance.now();
        frame((now - t) / 1000, false);
        t = now;
      };
    } catch {
      /* no worker allowed: friends will see the host freeze */
    }
  } else if (!document.hidden && ticker) {
    ticker.terminate();
    ticker = null;
  }
  if (document.hidden) {
    store(game.save);
    if (game.mode === 'run' && !game.coop && !menus.cur) menus.open('pause');
  }
  last = performance.now();
}
document.addEventListener('visibilitychange', background);
addEventListener('pagehide', () => store(game.save));

// Without a graphics card there is no use in trying anything but the lightest picture
if (pipe.chip.kind === 'none' && !game.save.seen.quality) {
  game.save.opts.quality = game.save.opts.res = 0;
  game.settings();
}
menus.open('title');
const room = query.get('rom'),
  back = net.memory();
if (back) menus.rejoin(back.code, back.now);
else if (room) menus.invite(room);
/** The system can take the graphics away when memory is short. If it does not come back, start the page again. */
stage.addEventListener('webglcontextlost', () => {
  store(game.save);
  setTimeout(() => {
    if (!document.hidden && pipe.renderer.getContext().isContextLost()) location.reload();
  }, 4000);
});
if (import.meta.env.DEV || query.has('debug')) Object.assign(window, { dbg: { game, pipe, input, hud, net, menus, frame } });
// The canvas asks for its typeface too late to be waited for
void document.fonts.load(`800 20px ${UI_FONT}`).catch(() => []);
void document.fonts.ready.then(() => {
  hud.resize();
  $('#fade').className = '';
});
if (!query.has('hold')) requestAnimationFrame(loop);
