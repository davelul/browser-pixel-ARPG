import type { Game } from '../game/game';
import type { Opts } from '../game/items';
import { esc } from './hud';
import { BINDS, keyName } from './input';

/**
 * Every setting is one row here. Add a row and its key in Opts (items.ts), and the screen, the
 * gamepad and saving work by themselves. `Game.settings()` runs after each change.
 */
type Keys<T> = { [K in keyof Opts]-?: Opts[K] extends T ? K : never }[keyof Opts];
type Row =
  | { kind: 'slide'; k: Keys<number>; name: string; hint?: string; lo?: number; hi?: number }
  | { kind: 'pick'; k: Keys<number>; name: string; hint?: string; of: string[] }
  | { kind: 'flip'; k: Keys<boolean>; name: string; hint?: string; only?: 'touch' | 'keys' }
  | { kind: 'button'; run: string; name: string; hint?: string | ((g: Game) => string); label: (g: Game) => string; show?: () => boolean };

export const TABS: { id: string; name: string; rows: Row[] }[] = [
  {
    id: 'lyd',
    name: 'Sound',
    rows: [
      { kind: 'slide', k: 'music', name: 'Music' },
      { kind: 'slide', k: 'sfx', name: 'Sound effects' },
      { kind: 'slide', k: 'amb', name: 'Ambience', hint: 'Wind, water and fires' },
    ],
  },
  {
    id: 'bilde',
    name: 'Picture',
    rows: [
      {
        kind: 'pick',
        k: 'res',
        name: 'Sharpness',
        hint: "Full is your screen's own resolution. If the game stutters, lower this first",
        of: ['Low', 'Medium', 'High', 'Full'],
      },
      { kind: 'pick', k: 'quality', name: 'Light and shadows', of: ['Simple', 'Good', 'Full'] },
      { kind: 'slide', k: 'bright', name: 'Brightness', lo: 0.7, hi: 1.5 },
      { kind: 'slide', k: 'flash', name: 'Flashes', hint: 'Turn down if blinking light bothers you' },
      {
        kind: 'button',
        run: 'full',
        name: 'Fullscreen',
        label: () => (document.fullscreenElement ? 'Turn off' : 'Turn on'),
        show: () => document.fullscreenEnabled,
      },
      {
        kind: 'button',
        run: 'open:chip',
        name: 'Graphics card',
        hint: (g) => (g.pipe.chip.kind === 'none' ? 'Not in use. The browser draws without it' : `The game uses ${esc(g.pipe.chip.name)}`),
        label: () => 'Is the game slow?',
        show: () => !matchMedia('(pointer: coarse)').matches,
      },
    ],
  },
  {
    id: 'spill',
    name: 'Game',
    rows: [
      { kind: 'slide', k: 'shake', name: 'Camera shake' },
      { kind: 'flip', k: 'numbers', name: 'Damage numbers' },
      { kind: 'flip', k: 'auto', name: 'Attack automatically', hint: 'Your hero attacks when an enemy is near. Mobile only' },
      { kind: 'flip', k: 'buzz', name: 'Vibration', hint: 'On mobile and gamepad' },
      { kind: 'button', run: 'open:reset', name: 'Saved game', label: () => 'Delete everything' },
    ],
  },
  { id: 'styring', name: 'Controls', rows: [] },
];

const FIXED: Record<'touch' | 'pad', [string, string][]> = {
  touch: [
    ['Move', 'Left thumb, anywhere'],
    ['Attack', 'Large button. Hold for a combo'],
    ['Heavy attack', 'The axe button. Hold to charge'],
    ['Dash', 'The arrow'],
    ['Abilities', 'Tap, or drag to aim'],
    ['Drink', 'The flask'],
    ['Wear a find', 'Tap the suggestion'],
  ],
  pad: [
    ['Move', 'Left stick'],
    ['Aim', 'Right stick'],
    ['Attack', 'X'],
    ['Heavy attack', 'LT. Hold to charge'],
    ['Dash', 'A'],
    ['Abilities', 'RB, B and Y'],
    ['Ultimate', 'RT'],
    ['Drink', 'LB'],
    ['Use', 'D-pad up'],
    ['Wear a find', 'D-pad left'],
    ['Equipment', 'Select'],
  ],
};

function row(r: Row, g: Game) {
  const o = g.save.opts,
    hint = typeof r.hint === 'function' ? r.hint(g) : r.hint,
    name = `<span class="nm">${r.name}${hint ? `<small>${hint}</small>` : ''}</span>`;
  switch (r.kind) {
    case 'slide': {
      const lo = r.lo ?? 0,
        hi = r.hi ?? 1,
        v = o[r.k];
      return `<label class="opt">${name}<span class="sld"><input type="range" min="${lo}" max="${hi}" step="0.05" value="${v}" data-opt="${r.k}" aria-label="${r.name}" style="--v:${(v - lo) / (hi - lo)}"><u>${Math.round(v * 100)}%</u></span></label>`;
    }
    case 'pick':
      return `<div class="opt">${name}<span class="seg" role="group" aria-label="${r.name}">${r.of
        .map((q, i) => `<button data-do="opt:${r.k}:${i}" aria-pressed="${o[r.k] === i}" class="${o[r.k] === i ? 'on' : ''}">${q}</button>`)
        .join('')}</span></div>`;
    case 'flip':
      return `<div class="opt">${name}<button class="flip ${o[r.k] ? 'on' : ''}" data-do="opt:${r.k}:x" role="switch" aria-checked="${o[r.k]}" aria-label="${r.name}"><i></i><span>${o[r.k] ? 'On' : 'Off'}</span></button></div>`;
    case 'button':
      return r.show && !r.show() ? '' : `<div class="opt">${name}<button data-do="${r.run}">${r.label(g)}</button></div>`;
  }
}

/** `wait` is the action that is listening for a new key. */
function controls(g: Game, wait: string) {
  const m = g.input.mode;
  if (m !== 'mouse')
    return `<dl class="binds">${FIXED[m].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="dim">${m === 'pad' ? 'Use the keyboard to change keys.' : 'Connect a keyboard or gamepad at any time. The game switches by itself.'}</p>`;
  const own = Object.keys(g.save.opts.keys).length;
  return `<dl class="binds"><div><dt>Attack</dt><dd>Left mouse button</dd></div><div><dt>Heavy attack</dt><dd>Right mouse button</dd></div>${BINDS.map(
    ([a, n]) =>
      `<div><dt>${n}</dt><dd><button data-do="bind:${a}" class="${wait === a ? 'wait' : ''}" aria-label="${n}, now ${keyName(g.input.code(a))}. Press to change">${wait === a ? 'Press a key' : keyName(g.input.code(a))}</button></dd></div>`,
  ).join(
    '',
  )}</dl><div class="row"><p class="dim">The arrow keys always work. Esc opens the menu.</p>${own ? '<button data-do="unbind">Reset the keys</button>' : ''}</div>`;
}

const WINDOWS = `<ol><li>Type "graphics settings" in the Windows Start menu and open them.</li><li>Find the browser you play in, for example Chrome. If it isn't listed, add it with the button for adding an app.</li><li>Open its options and choose <b>High performance</b>.</li><li>Close every browser window and open the game again.</li></ol><p class="dim">If it is a laptop, keep it plugged in.</p>`;
/** Help for a player whose browser draws with the wrong graphics chip, or with none. */
export function chipHelp(g: Game) {
  const { name, kind } = g.pipe.chip,
    win = /windows/i.test(navigator.userAgent);
  if (kind === 'none')
    return `<p>The browser draws the game without the graphics card, and that makes everything slow.</p><ol><li>Open the browser's settings and search for "graphics" or "hardware".</li><li>Turn on <b>graphics acceleration</b>. It may also be called hardware acceleration.</li><li>Restart the browser.</li></ol><p class="dim">If that doesn't help, the graphics card driver needs an update.</p>`;
  if (kind === 'inner')
    return `<p>The browser uses the built-in graphics chip, ${esc(name)}. If the PC also has a card of its own, from NVIDIA or AMD, the game runs much better on that.</p>${win ? WINDOWS : "<p>Choose the most powerful graphics card for the browser in your computer's settings, and restart the browser.</p>"}<p class="dim">If it only has the built-in one, choose Low sharpness and Simple under Light and shadows.</p>`;
  return `<p>The game uses ${esc(name)}.</p><p>Lower the sharpness first, then the light and shadows. Close other tabs and programs that use a lot of power.</p>`;
}

export function settings(g: Game, tab: string, wait: string) {
  const t = TABS.find((q) => q.id === tab) ?? TABS[0];
  return `<div class="tabs" role="tablist">${TABS.map((q) => `<button role="tab" aria-selected="${q === t}" class="${q === t ? 'on' : ''}" data-do="stab:${q.id}">${q.name}</button>`).join('')}</div><div class="rows">${t.id === 'styring' ? controls(g, wait) : t.rows.map((r) => row(r, g)).join('')}</div>`;
}
