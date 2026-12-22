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
    name: 'Lyd',
    rows: [
      { kind: 'slide', k: 'music', name: 'Musikk' },
      { kind: 'slide', k: 'sfx', name: 'Lydeffekter' },
      { kind: 'slide', k: 'amb', name: 'Omgivelser', hint: 'Vind, vann og bål' },
    ],
  },
  {
    id: 'bilde',
    name: 'Bilde',
    rows: [
      {
        kind: 'pick',
        k: 'res',
        name: 'Skarphet',
        hint: 'Full er skjermens egen oppløsning. Hakker spillet, velg lavere her først',
        of: ['Lav', 'Middels', 'Høy', 'Full'],
      },
      { kind: 'pick', k: 'quality', name: 'Lys og skygger', of: ['Enkel', 'God', 'Full'] },
      { kind: 'slide', k: 'bright', name: 'Lysstyrke', lo: 0.7, hi: 1.5 },
      { kind: 'slide', k: 'flash', name: 'Lysglimt', hint: 'Skru ned hvis blinkende lys er ubehagelig' },
      {
        kind: 'button',
        run: 'full',
        name: 'Fullskjerm',
        label: () => (document.fullscreenElement ? 'Slå av' : 'Slå på'),
        show: () => document.fullscreenEnabled,
      },
      {
        kind: 'button',
        run: 'open:chip',
        name: 'Grafikkort',
        hint: (g) => (g.pipe.chip.kind === 'none' ? 'Ikke i bruk. Nettleseren tegner uten' : `Spillet bruker ${esc(g.pipe.chip.name)}`),
        label: () => 'Går spillet tregt?',
        show: () => !matchMedia('(pointer: coarse)').matches,
      },
    ],
  },
  {
    id: 'spill',
    name: 'Spill',
    rows: [
      { kind: 'slide', k: 'shake', name: 'Kameraristing' },
      { kind: 'flip', k: 'numbers', name: 'Skadetall' },
      { kind: 'flip', k: 'auto', name: 'Slå automatisk', hint: 'Helten slår selv når en fiende er nær. Gjelder mobil' },
      { kind: 'flip', k: 'buzz', name: 'Vibrasjon', hint: 'På mobil og håndkontroll' },
      { kind: 'button', run: 'open:reset', name: 'Lagret spill', label: () => 'Slett alt' },
    ],
  },
  { id: 'styring', name: 'Styring', rows: [] },
];

const FIXED: Record<'touch' | 'pad', [string, string][]> = {
  touch: [
    ['Gå', 'Venstre tommel, hvor som helst'],
    ['Slå', 'Stor knapp. Hold inne for kombo'],
    ['Tungt slag', 'Knappen med øksen. Hold inne for å lade'],
    ['Byks', 'Pilen'],
    ['Evner', 'Trykk, eller dra for å sikte'],
    ['Drikk', 'Flasken'],
    ['Ta på et funn', 'Trykk på forslaget'],
  ],
  pad: [
    ['Gå', 'Venstre spak'],
    ['Sikt', 'Høyre spak'],
    ['Slå', 'X'],
    ['Tungt slag', 'LT. Hold inne for å lade'],
    ['Byks', 'A'],
    ['Evner', 'RB, B og Y'],
    ['Den store evnen', 'RT'],
    ['Drikk', 'LB'],
    ['Bruk', 'Opp på krysset'],
    ['Ta på et funn', 'Venstre på krysset'],
    ['Utstyr', 'Select'],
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
      return `<label class="opt">${name}<span class="sld"><input type="range" min="${lo}" max="${hi}" step="0.05" value="${v}" data-opt="${r.k}" aria-label="${r.name}" style="--v:${(v - lo) / (hi - lo)}"><u>${Math.round(v * 100)} %</u></span></label>`;
    }
    case 'pick':
      return `<div class="opt">${name}<span class="seg" role="group" aria-label="${r.name}">${r.of
        .map((q, i) => `<button data-do="opt:${r.k}:${i}" aria-pressed="${o[r.k] === i}" class="${o[r.k] === i ? 'on' : ''}">${q}</button>`)
        .join('')}</span></div>`;
    case 'flip':
      return `<div class="opt">${name}<button class="flip ${o[r.k] ? 'on' : ''}" data-do="opt:${r.k}:x" role="switch" aria-checked="${o[r.k]}" aria-label="${r.name}"><i></i><span>${o[r.k] ? 'På' : 'Av'}</span></button></div>`;
    case 'button':
      return r.show && !r.show() ? '' : `<div class="opt">${name}<button data-do="${r.run}">${r.label(g)}</button></div>`;
  }
}

/** `wait` is the action that is listening for a new key. */
function controls(g: Game, wait: string) {
  const m = g.input.mode;
  if (m !== 'mouse')
    return `<dl class="binds">${FIXED[m].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="dim">${m === 'pad' ? 'Bruk tastaturet for å bytte taster.' : 'Koble til tastatur eller håndkontroll når som helst. Spillet bytter selv.'}</p>`;
  const own = Object.keys(g.save.opts.keys).length;
  return `<dl class="binds"><div><dt>Slå</dt><dd>Venstre museknapp</dd></div><div><dt>Tungt slag</dt><dd>Høyre museknapp</dd></div>${BINDS.map(
    ([a, n]) =>
      `<div><dt>${n}</dt><dd><button data-do="bind:${a}" class="${wait === a ? 'wait' : ''}" aria-label="${n}, nå ${keyName(g.input.code(a))}. Trykk for å bytte">${wait === a ? 'Trykk en tast' : keyName(g.input.code(a))}</button></dd></div>`,
  ).join(
    '',
  )}</dl><div class="row"><p class="dim">Piltastene virker alltid. Esc åpner menyen.</p>${own ? '<button data-do="unbind">Tilbakestill tastene</button>' : ''}</div>`;
}

const WINDOWS = `<ol><li>Skriv «grafikkinnstillinger» i Start-menyen i Windows og åpne dem.</li><li>Finn nettleseren du spiller i, for eksempel Chrome. Står den ikke der, legg den til med knappen for å legge til app.</li><li>Åpne valgene for den og velg <b>Høy ytelse</b>.</li><li>Lukk alle vinduene i nettleseren og åpne spillet igjen.</li></ol><p class="dim">Er det en bærbar PC, bør laderen stå i.</p>`;
/** Help for a player whose browser draws with the wrong graphics chip, or with none. */
export function chipHelp(g: Game) {
  const { name, kind } = g.pipe.chip,
    win = /windows/i.test(navigator.userAgent);
  if (kind === 'none')
    return `<p>Nettleseren tegner spillet uten grafikkortet, og da går alt tregt.</p><ol><li>Åpne innstillingene i nettleseren og søk etter «grafikk» eller «maskinvare».</li><li>Slå på <b>grafikkakselerasjon</b>. Den kan også hete maskinvareakselerasjon.</li><li>Start nettleseren på nytt.</li></ol><p class="dim">Hjelper det ikke, må driveren til grafikkortet oppdateres.</p>`;
  if (kind === 'inner')
    return `<p>Nettleseren bruker det innebygde grafikkortet, ${esc(name)}. Har PC-en et eget kort i tillegg, fra NVIDIA eller AMD, går spillet mye bedre på det.</p>${win ? WINDOWS : '<p>Velg det kraftigste grafikkortet for nettleseren i innstillingene på maskinen, og start nettleseren på nytt.</p>'}<p class="dim">Har den bare det innebygde, velg Lav skarphet og Enkel under Lys og skygger.</p>`;
  return `<p>Spillet bruker ${esc(name)}.</p><p>Velg lavere skarphet først, og så enklere lys og skygger. Lukk andre faner og programmer som bruker mye.</p>`;
}

export function settings(g: Game, tab: string, wait: string) {
  const t = TABS.find((q) => q.id === tab) ?? TABS[0];
  return `<div class="tabs" role="tablist">${TABS.map((q) => `<button role="tab" aria-selected="${q === t}" class="${q === t ? 'on' : ''}" data-do="stab:${q.id}">${q.name}</button>`).join('')}</div><div class="rows">${t.id === 'styring' ? controls(g, wait) : t.rows.map((r) => row(r, g)).join('')}</div>`;
}
