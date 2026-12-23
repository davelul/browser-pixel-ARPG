import { ABILITIES, abilitiesOf, RANK_MAX, rankCost, ultsOf, type AbilityDef } from '../game/data';
import type { Game } from '../game/game';
import {
  bookPower,
  chargesOf,
  EL_NAME,
  FORM_RANK,
  FORMS,
  formCd,
  formOf,
  formsIn,
  FUSE,
  FUSE_LEVELS,
  fuseLevel,
  isUlt,
  learn,
  pickForm,
  pickUlt,
  setSlot,
  spellLock,
  ultOf,
  type FuseId,
} from '../game/spells';
import { cooldown, rankMul } from '../game/stats';
import { doorOpen, SLOT_AT, slotOpen } from '../game/steps';
import { MAPS, MISSIONS } from '../world/maps';
import { img } from './icons';
import { keyName } from './input';

/** The rune master's screen: what you carry and what you can learn on the left, all about the chosen one on the right. */
const st = { tab: 'evner', sel: '' };
const num = (v: number) => (Math.round(v * 10) / 10).toString(),
  btn = (d: string, t: string, c = '', off = false) => `<button data-do="${d}" class="${c}"${off ? ' disabled' : ''}>${t}</button>`,
  coin = (n: number) => `<span class="cost">${img('coin')}${n}</span>`;

/** Why it is closed, short enough for a tile. */
const short = (a: AbilityDef) => (a.boss === undefined ? `Level ${a.lvl}` : (MAPS[MISSIONS[a.boss]]?.name ?? 'Boss'));
/** Where it sits among the buttons of the fight, from 0. The ultimate is 3. */
const seat = (g: Game, a: AbilityDef) => (isUlt(a.id) ? (ultOf(g.char, a.cls) === a.id ? 3 : -1) : g.char.slots.indexOf(a.id));

function tile(g: Game, a: AbilityDef, learning = false) {
  const r = g.char.ranks[a.id] ?? 0,
    lock = spellLock(g.save, a.id),
    p = rankCost(a, r);
  return `<button data-do="spell:${a.id}" class="sp-tile ${st.sel === a.id ? 'sel' : ''} ${lock ? 'no' : ''}" aria-label="${a.name}${lock ? `, ${lock}` : ''}">${img(a.id)}<span>${a.name}</span>${
    lock
      ? `<small>${img('lock')}${short(a)}</small>`
      : learning
        ? `<small class="${p > g.save.gold ? 'dn' : 'up'}">${p ? coin(p) : 'Free'}</small>`
        : isUlt(a.id)
          ? ''
          : `<small>Level ${r}</small>`
  }</button>`;
}
/** What the button of a slot is called where you play: a key, a button of the gamepad, or its number on a touch screen. */
const slotKey = (g: Game, i: number) =>
  g.input.mode === 'pad'
    ? ['RB', 'B', 'Y', 'RT'][i]
    : g.input.mode === 'touch'
      ? ['1', '2', '3', '★'][i]
      : keyName(g.input.code(['a0', 'a1', 'a2', 'ult'][i]));
/** The four buttons of the fight, as they are filled now. */
function belt(g: Game) {
  const c = g.char,
    key = (n: string, id: string, i: number) =>
      id
        ? `<button data-do="spell:${id}" class="${st.sel === id ? 'sel' : ''} ${slotOpen(g.save, i) ? '' : 'no'}"><i>${n}</i>${img(id)}<span><b>${ABILITIES[id].name}</b><small>${!slotOpen(g.save, i) ? `Opens at level ${SLOT_AT[i]}` : isUlt(id) ? 'Ultimate' : `Level ${c.ranks[id] ?? 1}`}</small></span></button>`
        : `<p><i>${n}</i><span>Empty</span></p>`;
  return `<div class="sp-belt">${c.slots.map((id, i) => key(slotKey(g, i), id, i)).join('')}${key(slotKey(g, 3), ultOf(c, g.save.cls), 3)}</div>`;
}
/** The sum behind the damage, with the hero's own numbers, so it shows what makes the ability stronger. */
function maths(g: Game, a: AbilityDef, part: number) {
  const S = g.me.sheet,
    box = (v: string, t: string) => `<span><b>${v}</b><small>${t}</small></span>`,
    fire = a.el === 'fire' && S.fire > 1 ? `<i>×</i>${box(`${Math.round(S.fire * 100)}%`, 'fire damage')}` : '',
    all = S.s.dmg * part * (1 + S.s.power / 100) * (fire ? S.fire : 1);
  return `<div class="sp-maths">${box(num(S.s.dmg), 'your damage')}<i>×</i>${box(`${Math.round(part * 100)}%`, 'this ability')}<i>×</i>${box(`${Math.round(100 + S.s.power)}%`, 'ability damage')}${fire}<i>=</i>${box(`${Math.round(all)}`, 'each hit')}</div>`;
}
function detail(g: Game, a: AbilityDef, master: boolean) {
  const c = g.char,
    r = c.ranks[a.id] ?? 0,
    lock = spellLock(g.save, a.id),
    ult = isUlt(a.id),
    at = seat(g, a),
    bits = formOf(c, a.id),
    p = rankCost(a, r),
    s = g.me.sheet.s,
    lv = Math.max(1, r),
    part = (n: number, b = bits) => a.mul * rankMul(n) * formsIn(a.id, b).reduce((k, f) => k * (f.mul ?? 1), 1),
    cd = (n: number, b = bits) => cooldown(a.id, n, s.cdr) * formCd(a.id, b),
    uses = chargesOf(a.id, bits),
    town = g.mode !== 'run',
    tag = lock
      ? `<em class="dn">${lock}</em>`
      : at >= 0
        ? `<em class="up">${at === 3 ? 'Your ultimate' : `In use on ${slotKey(g, at)}`}</em>`
        : r || ult
          ? '<em>Learned, not in use</em>'
          : `<em>${master ? 'Ready to learn' : 'Ylva in Lanternheim can teach you this'}</em>`;
  const head = `<div class="sp-head">${img(a.id)}<div><h3>${a.name}</h3><small>${img('el_' + a.el)}${EL_NAME[a.el]}${ult ? ' ultimate' : ''}</small>${tag}</div></div><p class="sp-what">${a.text}</p>${a.combo ? `<p class="sp-tip"><b>Combo</b> ${a.combo}</p>` : ''}`;
  if (ult)
    return `${head}<h4>How it scales</h4>${maths(g, a, a.mul)}<p class="dim">Ultimates have no cooldown and no levels. You charge them by hitting enemies, and they grow with your damage and ability damage.</p>${
      !lock && at < 0 && town ? `<div class="sp-do">${btn(`ultpick:${a.id}`, 'Use this ultimate', 'main')}</div>` : ''
    }`;
  const next = r && r < RANK_MAX ? r + 1 : 0,
    row = (t: string, f: (n: number, b?: number) => string) =>
      `<tr><th>${t}</th><td>${f(lv)}</td>${next ? `<td class="up">${f(next)}</td>` : ''}${r < RANK_MAX ? `<td>${f(RANK_MAX, 3)}</td>` : ''}</tr>`,
    all = (k: number) => Math.round(s.dmg * k * (1 + s.power / 100) * (a.el === 'fire' ? g.me.sheet.fire : 1)),
    table = `<table class="sp-table"><tr><th></th><td>${r ? `Level ${r}` : 'Level 1'}</td>${next ? `<td>Level ${next}</td>` : ''}${r < RANK_MAX ? `<td>Level ${RANK_MAX}</td>` : ''}</tr>${row('Damage, each hit', (n, b) => `${all(part(n, b))}`)}${row('Cooldown', (n, b) => `${num(cd(n, b))} s`)}${uses > 1 || FORMS[a.id].some((f) => f.charges) ? row('Stored uses', (_, b) => `${chargesOf(a.id, b ?? bits)}`) : ''}</table>`;
  const forms = `<h4>Forms<small>${r < FORM_RANK ? `Pick one at level ${FORM_RANK}, get both at level ${RANK_MAX}` : r < RANK_MAX ? `Pick one. You get both at level ${RANK_MAX}` : 'You have both'}</small></h4><div class="sp-forms">${FORMS[
    a.id
  ]
    .map((f, i) => {
      const on = !!(bits & (1 << i));
      return `<button data-do="form:${a.id}:${i + 1}" class="${on ? 'on' : ''}"${r < FORM_RANK || !town ? ' disabled' : ''}><b>${f.name}</b><span>${f.text}</span></button>`;
    })
    .join('')}</div>`;
  const steps = `<div class="sp-steps" aria-label="Level ${r} of ${RANK_MAX}">${Array.from({ length: RANK_MAX }, (_, n) => `<i class="${n < r ? 'f' : ''} ${n + 1 === FORM_RANK || n + 1 === RANK_MAX ? 'k' : ''}">${n + 1}</i>`).join('')}</div>`;
  const slots =
    r && town
      ? `<div class="sp-row"><span>Use it on</span>${[0, 1, 2].map((i) => btn(`slot:${a.id}:${i}`, slotKey(g, i), c.slots[i] === a.id ? 'on' : '')).join('')}</div>`
      : '';
  const buy =
    lock || !master
      ? ''
      : r >= RANK_MAX
        ? '<p class="up">Mastered</p>'
        : btn(`rank:${a.id}`, `${r ? `Improve to level ${r + 1}` : 'Learn'} ${p ? coin(p) : 'for free'}`, 'main', g.save.gold < p);
  return `${head}${steps}<h4>How it scales</h4>${table}${maths(g, a, part(lv))}<p class="dim">Better weapons and hero levels raise your damage. Gear, talents and found formulas raise ability damage (+${Math.round(s.power)}%) and shorten cooldowns (${Math.round(s.cdr)}% now, 45% at most). Critical hits do ${Math.round(100 + s.critDmg)}%.</p>${forms}${
    slots || buy ? `<div class="sp-do">${slots}${buy}</div>` : ''
  }`;
}
function book(g: Game) {
  const b = g.char.book,
    all = Object.keys(FUSE) as FuseId[],
    n = all.filter((k) => b[k]).length;
  return `<p class="dim">Use two abilities of different elements right after each other to create a formula. The button lights up when the next ability fits. A friend can also give you the first half. You have found ${n} of ${all.length}${n ? `, which makes your abilities ${bookPower(g.char)}% stronger` : ''}.</p><ul class="sp-book">${all
    .map((k) => {
      const f = FUSE[k],
        u = b[k] ?? 0,
        lv = fuseLevel(u),
        next = FUSE_LEVELS[lv];
      return `<li class="${u ? '' : 'no'}" style="--c:${f.col}">${img(u ? 'fuse_' + k : 'fuse_none')}<div><b>${u ? f.name : 'Unknown formula'}</b><small>${img('el_' + f.a)}${EL_NAME[f.a]} + ${img('el_' + f.b)}${EL_NAME[f.b]}</small><p>${u ? f.text : 'Try the two together.'}</p>${u ? `<small>Level ${lv}${next ? `, ${u} of ${next} uses` : ', mastered'}</small>` : ''}</div></li>`;
    })
    .join('')}</ul>`;
}
/** Without the master it can be read, and in town moved about, but nothing is taught. */
export function runesPanel(g: Game, master = true): string {
  const cls = g.save.cls,
    c = g.char,
    A = abilitiesOf(cls),
    U = ultsOf(cls),
    shut = (a: AbilityDef) => !!spellLock(g.save, a.id);
  if (ABILITIES[st.sel]?.cls !== cls) st.sel = c.slots.find(Boolean) || A[0].id;
  const mix = doorOpen(g.save, 'runes');
  if (!mix) st.tab = 'evner';
  const tabs = mix
    ? `<div class="tabs">${btn('sptab:evner', 'Abilities', st.tab === 'evner' ? 'on' : '')}${btn('sptab:bok', 'Formula Book', st.tab === 'bok' ? 'on' : '')}</div>`
    : '';
  if (st.tab === 'bok') return tabs + book(g);
  const part = (t: string, note: string, q: AbilityDef[], learning = false) =>
    q.length ? `<h4>${t}<small>${note}</small></h4><div class="sp-grid">${q.map((a) => tile(g, a, learning)).join('')}</div>` : '';
  const spare = A.filter((a) => c.ranks[a.id] && !c.slots.includes(a.id)),
    open = A.filter((a) => !c.ranks[a.id] && !shut(a)),
    later = A.filter((a) => !c.ranks[a.id] && shut(a)).sort((a, b) => (a.boss ?? -1) - (b.boss ?? -1) || a.lvl - b.lvl),
    ults = U.filter((a) => ultOf(c, cls) !== a.id);
  return `${tabs}<div class="sp-split"><div class="sp-list"><h4>In use</h4>${belt(g)}${part('Learned', 'Pick one and choose a button for it', spare)}${part('Ready to learn', master ? 'Yours for gold' : 'Ylva in Lanternheim teaches these', open, true)}${part('Other ultimates', 'You carry one at a time', ults)}${part('Later', 'By level, or from the boss of a map', later)}</div><aside class="sp-side">${detail(g, ABILITIES[st.sel], master)}</aside></div>`;
}
/** Handles a press on this screen. Returns the sound to play, or nothing when the press belongs elsewhere. */
export function runesAct(g: Game, c: string, a: string, b: string): string {
  switch (c) {
    case 'sptab':
      st.tab = a;
      return 'ui';
    case 'spell':
      st.sel = a;
      return 'ui';
    case 'rank': {
      const had = g.char.ranks[a];
      if (!learn(g.save, a)) return 'wrong';
      g.recalc();
      return had ? 'anvil' : 'level';
    }
    case 'slot':
      setSlot(g.char, a, +b);
      return 'equipcloth';
    case 'form':
      return pickForm(g.char, a, +b as 1 | 2) ? 'talent' : 'wrong';
    case 'ultpick':
      return pickUlt(g.save, a) ? 'talent' : 'wrong';
  }
  return '';
}
