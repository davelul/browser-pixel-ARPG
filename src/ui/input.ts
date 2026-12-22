export type Aim = { x: number; y: number } | null;
export interface Input {
  mx: number;
  my: number;
  ax: number;
  ay: number;
  attack: boolean;
  /** Held down for as long as the player wants to load the blow. */
  heavy: boolean;
  press: Map<string, Aim>;
  mouse: { x: number; y: number; on: boolean };
  mode: 'mouse' | 'touch' | 'pad';
  any: number;
  poll(): void;
  buzz(ms: number): void;
  onMode: (m: Input['mode']) => void;
  onMenu: (k: string) => void;
  menu: boolean;
  /** When set, the next key goes here instead of to the game. */
  grab: ((code: string) => void) | null;
  /** Use the player's own keys. Anything left out keeps its default. */
  bind(own: Record<string, string>): void;
  code(action: string): string;
}
/** Actions the player can move to another key: id, name and default. */
export const BINDS: [string, string, string][] = [
  ['up', 'Move up', 'KeyW'],
  ['left', 'Move left', 'KeyA'],
  ['down', 'Move down', 'KeyS'],
  ['right', 'Move right', 'KeyD'],
  ['heavy', 'Heavy attack', 'KeyV'],
  ['dash', 'Dash', 'Space'],
  ['a0', 'Ability 1', 'KeyQ'],
  ['a1', 'Ability 2', 'KeyE'],
  ['a2', 'Ability 3', 'KeyR'],
  ['ult', 'Ultimate', 'KeyF'],
  ['potion', 'Drink', 'KeyC'],
  ['use', 'Use, talk, open', 'KeyG'],
  ['wear', 'Wear what you just found', 'KeyH'],
  ['bag', 'Equipment', 'KeyI'],
  ['emote', 'Say something to the team', 'KeyT'],
];
const NAMES: Record<string, string> = {
  Space: 'Space',
  ShiftLeft: 'Shift',
  ShiftRight: 'Right Shift',
  ControlLeft: 'Ctrl',
  ControlRight: 'Right Ctrl',
  AltLeft: 'Alt',
  AltRight: 'Alt Gr',
  Enter: 'Enter',
  Tab: 'Tab',
  Backspace: 'Delete',
  CapsLock: 'Caps',
  Semicolon: 'Ø',
  Quote: 'Æ',
  BracketLeft: 'Å',
  Comma: ',',
  Period: '.',
  Slash: '-',
  Minus: '+',
  Backquote: '|',
  IntlBackslash: '<',
};
/** What is printed on a key, assuming a Norwegian keyboard for the odd ones. */
export const keyName = (c: string) => NAMES[c] ?? c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
const KEYS: Record<string, string> = {
  Space: 'dash',
  ShiftLeft: 'dash',
  KeyQ: 'a0',
  Digit1: 'a0',
  KeyE: 'a1',
  Digit2: 'a1',
  KeyR: 'a2',
  Digit3: 'a2',
  KeyF: 'ult',
  Digit4: 'ult',
  KeyC: 'potion',
  Digit5: 'potion',
  KeyG: 'use',
  KeyH: 'wear',
  Enter: 'use',
  KeyI: 'bag',
  Tab: 'bag',
  KeyB: 'bag',
  Escape: 'esc',
  KeyP: 'esc',
  KeyT: 'emote',
};
const PAD: Record<number, string> = {
  0: 'dash',
  1: 'a1',
  3: 'a2',
  4: 'potion',
  5: 'a0',
  7: 'ult',
  8: 'bag',
  9: 'esc',
  12: 'use',
  13: 'emote',
  14: 'wear',
};

/** `mx`/`my` and `ax`/`ay` are in screen space: right and up are positive. */
export function makeInput(stage: HTMLElement, first: () => void): Input {
  const coarse = matchMedia('(pointer: coarse)').matches,
    down = new Set<string>(),
    padDown = new Set<number>();
  let keyX = 0,
    keyY = 0,
    padOn = false;
  const s: Input = {
    mx: 0,
    my: 0,
    ax: 0,
    ay: 0,
    attack: false,
    heavy: false,
    press: new Map(),
    mouse: { x: 0, y: 0, on: false },
    mode: coarse ? 'touch' : 'mouse',
    any: 0,
    menu: false,
    grab: null,
    bind: () => {},
    code: () => '',
    onMode: () => {},
    onMenu: () => {},
    buzz: () => {},
    poll: () => {},
  };
  const mode = (m: Input['mode']) => {
    if (s.mode === m && document.body.classList.contains(m)) return;
    s.mode = m;
    document.body.classList.remove('mouse', 'touch', 'pad');
    document.body.classList.add(m);
    s.onMode(m);
  };
  mode(s.mode);
  const hit = (k: string, a: Aim = null) => {
    s.any++;
    if (k === 'bag' || k === 'esc' || k === 'emote' || s.menu) s.onMenu(k);
    else s.press.set(k, a);
  };
  const base = Object.fromEntries(BINDS.map(([a, , c]) => [a, c]));
  let at: Record<string, string> = { ...base },
    keys = { ...KEYS };
  s.code = (a) => at[a] ?? '';
  s.bind = (own) => {
    at = { ...base, ...own };
    keys = { ...KEYS };
    for (const a in base) if (at[a] !== base[a] && keys[base[a]] === a) delete keys[base[a]];
    for (const a in at) {
      if (/^(up|left|down|right|heavy)$/.test(a)) delete keys[at[a]];
      else keys[at[a]] = a;
    }
    down.clear();
  };
  addEventListener('pointerup', first); // iOS only starts sound when a finger lifts
  const mv = () => {
      const h = (a: string, b: string) => (down.has(a) || down.has(b) ? 1 : 0);
      let x = h(at.right, 'ArrowRight') - h(at.left, 'ArrowLeft'),
        y = h(at.up, 'ArrowUp') - h(at.down, 'ArrowDown');
      const l = Math.hypot(x, y);
      if (l > 1) {
        x /= l;
        y /= l;
      }
      keyX = x;
      keyY = y;
      s.mx = x;
      s.my = y;
    },
    typing = (e: Event) => e.target instanceof HTMLInputElement;
  addEventListener('keydown', (e) => {
    first();
    if (typing(e)) return;
    if (s.grab) {
      e.preventDefault();
      if (!e.repeat) s.grab(e.code);
      return;
    }
    if (e.code === 'Tab' && s.menu) return;
    if (['Tab', 'Space'].includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return;
    if (s.mode === 'touch') mode('mouse');
    down.add(e.code);
    mv();
    if (keys[e.code]) hit(keys[e.code]);
    if (e.code === 'KeyJ') s.attack = true;
    if (e.code === at.heavy || e.code === 'KeyK') s.heavy = true;
  });
  addEventListener('keyup', (e) => {
    down.delete(e.code);
    mv();
    if (e.code === 'KeyJ') s.attack = false;
    if (e.code === at.heavy || e.code === 'KeyK') s.heavy = false;
  });
  addEventListener('blur', () => {
    down.clear();
    mv();
    s.attack = s.heavy = false;
  });
  // ---- floating stick on the left half, buttons on the right
  const stick = document.getElementById('stick')!,
    nub = stick.firstElementChild as HTMLElement,
    R = 46;
  let id = -1,
    ox = 0,
    oy = 0;
  stage.addEventListener('pointerdown', (e) => {
    first();
    s.any++;
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (e.pointerType === 'mouse') {
      mode('mouse');
      s.mouse = { x: e.clientX, y: e.clientY, on: true };
      return;
    }
    mode('touch');
    if (id < 0 && e.clientX < innerWidth * 0.55) {
      id = e.pointerId;
      ox = e.clientX;
      oy = e.clientY;
      stick.style.cssText = `left:${ox}px;top:${oy}px;bottom:auto;opacity:1`;
      nub.style.transform = '';
    }
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      s.mouse.x = e.clientX;
      s.mouse.y = e.clientY;
      s.mouse.on = true;
      if (s.mode === 'pad' && Math.hypot(e.movementX, e.movementY) > 3) mode('mouse');
      return;
    }
    if (e.pointerId !== id) return;
    let dx = e.clientX - ox,
      dy = e.clientY - oy;
    const l = Math.hypot(dx, dy);
    if (l > R * 1.6) {
      ox += dx * (1 - (R * 1.6) / l);
      oy += dy * (1 - (R * 1.6) / l);
      stick.style.left = ox + 'px';
      stick.style.top = oy + 'px';
    }
    const k = Math.min(1, l / R);
    dx /= l || 1;
    dy /= l || 1;
    nub.style.transform = `translate(${dx * k * R * 0.8}px,${dy * k * R * 0.8}px)`;
    const m = k < 0.18 ? 0 : Math.min(1, k * 1.25);
    s.mx = dx * m;
    s.my = -dy * m;
  });
  // Mouse buttons pressed together share one pointer: only the first and the last send down and up, so read the mask.
  let last = 0;
  const buttons = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const now = e.type === 'pointercancel' ? 0 : e.buttons,
      on = stage.contains(e.target as Node) ? now & ~last : 0,
      off = last & ~now;
    if (on & 1) s.attack = true;
    if (on & 2) s.heavy = true;
    if (off & 1) s.attack = false;
    if (off & 2) s.heavy = false;
    last = now;
  };
  stage.addEventListener('pointerdown', buttons);
  for (const k of ['pointermove', 'pointerup', 'pointercancel'] as const) addEventListener(k, buttons);
  const up = (e: PointerEvent) => {
    if (e.pointerId === id) {
      id = -1;
      s.mx = s.my = 0;
      stick.removeAttribute('style');
      nub.style.transform = '';
    }
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  addEventListener('contextmenu', (e) => e.preventDefault());
  document.querySelectorAll<HTMLElement>('[data-act]').forEach((b) => {
    const a = b.dataset.act!,
      aimed = /^(a\d|ult)$/.test(a),
      arrow = b.querySelector<HTMLElement>('.aim');
    let bx = 0,
      by = 0,
      on = -1,
      drag: Aim = null;
    b.addEventListener('pointerdown', (e) => {
      first();
      e.preventDefault();
      e.stopPropagation();
      b.classList.add('on');
      on = e.pointerId;
      bx = e.clientX;
      by = e.clientY;
      drag = null;
      try {
        b.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic pointer */
      }
      if (a === 'attack') {
        s.attack = true;
        s.any++;
      } else if (a === 'heavy') {
        s.heavy = true;
        s.any++;
      } else if (!aimed || e.pointerType === 'mouse') hit(a);
    });
    b.addEventListener('pointermove', (e) => {
      if (e.pointerId !== on || !aimed || e.pointerType === 'mouse') return;
      const x = (e.clientX - bx) / 60,
        y = -(e.clientY - by) / 60,
        l = Math.hypot(x, y);
      drag = l > 0.3 ? { x: x / Math.max(1, l), y: y / Math.max(1, l) } : null;
      if (arrow) arrow.style.cssText = drag ? `opacity:1;transform:rotate(${Math.atan2(x, y)}rad) scaleY(${0.6 + Math.min(1, l)})` : '';
    });
    const off = (e: PointerEvent, fire: boolean) => {
      if (e.pointerId !== on) return;
      on = -1;
      b.classList.remove('on');
      if (arrow) arrow.style.cssText = '';
      if (a === 'attack') s.attack = false;
      else if (a === 'heavy') s.heavy = false;
      else if (aimed && fire && e.pointerType !== 'mouse') hit(a, drag);
    };
    b.addEventListener('pointerup', (e) => off(e, true));
    b.addEventListener('pointercancel', (e) => off(e, false));
  });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());
  // ---- gamepad
  s.poll = () => {
    const p = navigator.getGamepads?.().find((g) => g?.connected);
    if (!p) return;
    const dz = (v: number) => (Math.abs(v) < 0.18 ? 0 : v),
      x = dz(p.axes[0] ?? 0),
      y = -dz(p.axes[1] ?? 0),
      busy = !!(x || y || p.buttons.some((b) => b.pressed));
    if (busy && s.mode !== 'pad') {
      first();
      mode('pad');
      s.any++;
    }
    if (s.mode !== 'pad') return;
    if (x || y || padOn) {
      s.mx = x || keyX;
      s.my = y || keyY;
    }
    padOn = !!(x || y);
    s.ax = dz(p.axes[2] ?? 0);
    s.ay = -dz(p.axes[3] ?? 0);
    s.attack = !!p.buttons[2]?.pressed;
    s.heavy = !!p.buttons[6]?.pressed;
    p.buttons.forEach((b, i) => {
      if (b.pressed && !padDown.has(i)) {
        padDown.add(i);
        if (PAD[i]) hit(PAD[i]);
      } else if (!b.pressed) padDown.delete(i);
    });
  };
  s.buzz = (ms) => {
    if (s.mode === 'touch') navigator.vibrate?.(Math.round(ms));
    else if (s.mode === 'pad')
      void navigator
        .getGamepads?.()
        .find((g) => g?.connected)
        ?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms * 1.6, strongMagnitude: Math.min(1, ms / 60), weakMagnitude: 0.5 })
        .catch(() => {});
  };
  return s;
}
