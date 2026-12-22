import { ABILITIES, abilitiesOf, RANK_MAX, rankCost, ultsOf, type AbilityDef } from '../game/data';
import type { Game } from '../game/game';
import {
  bookPower,
  canLearn,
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
import { img } from './icons';

/** The rune master's screen: every ability on the left, the chosen one on the right, and the book of formulas. */
const st = { tab: 'evner', sel: '' };
const num = (v: number) => (Math.round(v * 10) / 10).toString(),
  btn = (d: string, t: string, c = '', off = false) => `<button data-do="${d}" class="${c}"${off ? ' disabled' : ''}>${t}</button>`;

function tile(g: Game, a: AbilityDef) {
  const c = g.char,
    r = c.ranks[a.id] ?? 0,
    lock = spellLock(g.save, a.id),
    i = a.ult || isUlt(a.id) ? (ultOf(c, a.cls) === a.id ? 0 : -1) : c.slots.indexOf(a.id),
    own = isUlt(a.id) ? !lock : r > 0;
  return `<button data-do="spell:${a.id}" class="sp-tile ${st.sel === a.id ? 'sel' : ''} ${own ? '' : 'no'} ${i >= 0 ? 'in' : ''} ${!isUlt(a.id) && canLearn(g.save, a.id) ? 'can' : ''}" aria-label="${a.name}${lock ? `, ${lock}` : ''}">${img(a.id)}<span>${a.name}</span>${lock ? `<small>${a.boss === undefined ? `Level ${a.lvl}` : 'Boss'}</small>` : isUlt(a.id) ? '' : `<i class="sp-pips">${Array.from({ length: RANK_MAX }, (_, n) => `<u class="${n < r ? 'f' : ''}"></u>`).join('')}</i>`}${i >= 0 ? `<b>${isUlt(a.id) ? '★' : i + 1}</b>` : ''}</button>`;
}
function detail(g: Game, a: AbilityDef) {
  const c = g.char,
    r = c.ranks[a.id] ?? 0,
    lock = spellLock(g.save, a.id),
    ult = isUlt(a.id),
    bits = formOf(c, a.id),
    p = rankCost(a, r),
    dmg = (n: number) => Math.round(a.mul * rankMul(Math.max(1, n)) * formsIn(a.id, bits).reduce((k, f) => k * (f.mul ?? 1), 1) * 100),
    cd = (n: number) => num(cooldown(a.id, Math.max(1, n), g.me.sheet.s.cdr) * formCd(a.id, bits)),
    n = chargesOf(a.id, bits);
  const head = `<div class="sp-head">${img(a.id)}<div><h3>${a.name}</h3><small>${img('el_' + a.el)}${EL_NAME[a.el]}${ult ? ', ultimate' : ''}</small></div></div><p>${a.text}</p>${a.combo ? `<p class="dim">${a.combo}</p>` : ''}`;
  if (ult)
    return `${head}${lock ? `<p class="dn">${lock}</p>` : ultOf(c, a.cls) === a.id ? '<p class="up">This is your ultimate now.</p>' : btn(`ultpick:${a.id}`, 'Use this one', 'main')}`;
  const facts = `<dl class="sp-facts"><dt>Damage</dt><dd>${dmg(r)}%${r && r < RANK_MAX ? ` <em>→ ${dmg(r + 1)}%</em>` : ''}</dd><dt>Cooldown</dt><dd>${cd(r)} s${r && r < RANK_MAX ? ` <em>→ ${cd(r + 1)} s</em>` : ''}</dd>${n > 1 ? `<dt>Stored uses</dt><dd>${n}</dd>` : ''}<dt>Level</dt><dd>${r} of ${RANK_MAX}</dd></dl>`;
  const slots = r
    ? `<div class="sp-row"><span>Slot</span>${[0, 1, 2].map((i) => btn(`slot:${a.id}:${i}`, `${i + 1}`, c.slots[i] === a.id ? 'on' : '')).join('')}</div>`
    : '';
  const buy = lock
    ? `<p class="dn">${lock}</p>`
    : r >= RANK_MAX
      ? '<p class="up">Mastered. Both forms work at the same time.</p>'
      : btn(
          `rank:${a.id}`,
          `${r ? 'Improve' : 'Learn'} ${p ? `<span class="cost">${img('coin')}${p}</span>` : 'free'}`,
          'main',
          g.save.gold < p,
        );
  const forms = `<h4>Forms</h4><div class="sp-forms">${FORMS[a.id]
    .map((f, i) => {
      const on = !!(bits & (1 << i));
      return `<button data-do="form:${a.id}:${i + 1}" class="${on ? 'on' : ''}"${r < FORM_RANK ? ' disabled' : ''}><b>${f.name}</b><span>${f.text}</span></button>`;
    })
    .join(
      '',
    )}</div><p class="dim">${r < FORM_RANK ? `Choose a form from ability level ${FORM_RANK}.` : r < RANK_MAX ? `Switch whenever you like. At ability level ${RANK_MAX} you get both.` : ''}</p>`;
  return head + facts + buy + slots + forms;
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
export function runesPanel(g: Game): string {
  const cls = g.save.cls,
    A = abilitiesOf(cls),
    U = ultsOf(cls);
  if (ABILITIES[st.sel]?.cls !== cls) st.sel = g.char.slots.find(Boolean) || A[0].id;
  const tabs = `<div class="tabs">${btn('sptab:evner', 'Abilities', st.tab === 'evner' ? 'on' : '')}${btn('sptab:bok', 'Formula Book', st.tab === 'bok' ? 'on' : '')}</div>`;
  if (st.tab === 'bok') return tabs + book(g);
  return `${tabs}<div class="sp-split"><div class="sp-list"><div class="sp-grid">${A.map((a) => tile(g, a)).join('')}</div><h4>Ultimate</h4><div class="sp-grid">${U.map((a) => tile(g, a)).join('')}</div></div><aside class="sp-side">${detail(g, ABILITIES[st.sel])}</aside></div>`;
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
