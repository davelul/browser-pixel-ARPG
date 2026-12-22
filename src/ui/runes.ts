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
const num = (v: number) => (Math.round(v * 10) / 10).toString().replace('.', ','),
  btn = (d: string, t: string, c = '', off = false) => `<button data-do="${d}" class="${c}"${off ? ' disabled' : ''}>${t}</button>`;

function tile(g: Game, a: AbilityDef) {
  const c = g.char,
    r = c.ranks[a.id] ?? 0,
    lock = spellLock(g.save, a.id),
    i = a.ult || isUlt(a.id) ? (ultOf(c, a.cls) === a.id ? 0 : -1) : c.slots.indexOf(a.id),
    own = isUlt(a.id) ? !lock : r > 0;
  return `<button data-do="spell:${a.id}" class="sp-tile ${st.sel === a.id ? 'sel' : ''} ${own ? '' : 'no'} ${i >= 0 ? 'in' : ''} ${!isUlt(a.id) && canLearn(g.save, a.id) ? 'can' : ''}" aria-label="${a.name}${lock ? `, ${lock}` : ''}">${img(a.id)}<span>${a.name}</span>${lock ? `<small>${a.boss === undefined ? `Nivå ${a.lvl}` : 'Boss'}</small>` : isUlt(a.id) ? '' : `<i class="sp-pips">${Array.from({ length: RANK_MAX }, (_, n) => `<u class="${n < r ? 'f' : ''}"></u>`).join('')}</i>`}${i >= 0 ? `<b>${isUlt(a.id) ? '★' : i + 1}</b>` : ''}</button>`;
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
  const head = `<div class="sp-head">${img(a.id)}<div><h3>${a.name}</h3><small>${img('el_' + a.el)}${EL_NAME[a.el]}${ult ? ', stor evne' : ''}</small></div></div><p>${a.text}</p>${a.combo ? `<p class="dim">${a.combo}</p>` : ''}`;
  if (ult)
    return `${head}${lock ? `<p class="dn">${lock}</p>` : ultOf(c, a.cls) === a.id ? '<p class="up">Dette er den store evnen din nå.</p>' : btn(`ultpick:${a.id}`, 'Bruk denne', 'main')}`;
  const facts = `<dl class="sp-facts"><dt>Skade</dt><dd>${dmg(r)} %${r && r < RANK_MAX ? ` <em>→ ${dmg(r + 1)} %</em>` : ''}</dd><dt>Nedkjøling</dt><dd>${cd(r)} s${r && r < RANK_MAX ? ` <em>→ ${cd(r + 1)} s</em>` : ''}</dd>${n > 1 ? `<dt>Bruk på lager</dt><dd>${n}</dd>` : ''}<dt>Nivå</dt><dd>${r} av ${RANK_MAX}</dd></dl>`;
  const slots = r
    ? `<div class="sp-row"><span>Plass</span>${[0, 1, 2].map((i) => btn(`slot:${a.id}:${i}`, `${i + 1}`, c.slots[i] === a.id ? 'on' : '')).join('')}</div>`
    : '';
  const buy = lock
    ? `<p class="dn">${lock}</p>`
    : r >= RANK_MAX
      ? '<p class="up">Mestret. Begge formene virker samtidig.</p>'
      : btn(
          `rank:${a.id}`,
          `${r ? 'Styrk' : 'Lær'} ${p ? `<span class="cost">${img('coin')}${p}</span>` : 'gratis'}`,
          'main',
          g.save.gold < p,
        );
  const forms = `<h4>Former</h4><div class="sp-forms">${FORMS[a.id]
    .map((f, i) => {
      const on = !!(bits & (1 << i));
      return `<button data-do="form:${a.id}:${i + 1}" class="${on ? 'on' : ''}"${r < FORM_RANK ? ' disabled' : ''}><b>${f.name}</b><span>${f.text}</span></button>`;
    })
    .join(
      '',
    )}</div><p class="dim">${r < FORM_RANK ? `Velg en form fra evnenivå ${FORM_RANK}.` : r < RANK_MAX ? `Bytt når du vil. På evnenivå ${RANK_MAX} får du begge.` : ''}</p>`;
  return head + facts + buy + slots + forms;
}
function book(g: Game) {
  const b = g.char.book,
    all = Object.keys(FUSE) as FuseId[],
    n = all.filter((k) => b[k]).length;
  return `<p class="dim">Bruk to evner med ulikt element rett etter hverandre, så blir det en formel. Knappen lyser når neste evne passer. En venn kan også gi deg den første halvdelen. Du har funnet ${n} av ${all.length}${n ? `, og det gir ${bookPower(g.char)} % sterkere evner` : ''}.</p><ul class="sp-book">${all
    .map((k) => {
      const f = FUSE[k],
        u = b[k] ?? 0,
        lv = fuseLevel(u),
        next = FUSE_LEVELS[lv];
      return `<li class="${u ? '' : 'no'}" style="--c:${f.col}">${img(u ? 'fuse_' + k : 'fuse_none')}<div><b>${u ? f.name : 'Ukjent formel'}</b><small>${img('el_' + f.a)}${EL_NAME[f.a]} + ${img('el_' + f.b)}${EL_NAME[f.b]}</small><p>${u ? f.text : 'Prøv de to sammen.'}</p>${u ? `<small>Nivå ${lv}${next ? `, ${u} av ${next} bruk` : ', mestret'}</small>` : ''}</div></li>`;
    })
    .join('')}</ul>`;
}
export function runesPanel(g: Game): string {
  const cls = g.save.cls,
    A = abilitiesOf(cls),
    U = ultsOf(cls);
  if (ABILITIES[st.sel]?.cls !== cls) st.sel = g.char.slots.find(Boolean) || A[0].id;
  const tabs = `<div class="tabs">${btn('sptab:evner', 'Evner', st.tab === 'evner' ? 'on' : '')}${btn('sptab:bok', 'Formelbok', st.tab === 'bok' ? 'on' : '')}</div>`;
  if (st.tab === 'bok') return tabs + book(g);
  return `${tabs}<div class="split sp-split"><div class="list sp-list"><div class="sp-grid">${A.map((a) => tile(g, a)).join('')}</div><h4>Den store evnen</h4><div class="sp-grid">${U.map((a) => tile(g, a)).join('')}</div></div><aside class="side sp-side">${detail(g, ABILITIES[st.sel])}</aside></div>`;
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
