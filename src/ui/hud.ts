import type { Game, Ability } from '../game/game';
import { COOLDOWN } from '../game/game';
import { BAG, MAT_NAME, RARITY, salvage, score, SLOT_NAME, SLOTS, STAT_NAME, statOf, store, UNIQUE, upCost, type Item, type Mat, type Stat } from '../game/items';
import { icon } from './icons';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const img = (n: string, c?: string) => `<img src="${icon(n, c)}" alt="">`;
const itemImg = (it: Item) => img(it.slot, RARITY[it.rar].col);

export class Hud {
  private o = $<HTMLCanvasElement>('#over'); private x = this.o.getContext('2d')!; private cds: [Ability, HTMLElement, HTMLElement, HTMLElement, number][] = []; private last: Record<string, unknown> = {}; private sel: Item | null = null; private sT = 0; private tmp = { x: 0, y: 0 };
  constructor(private g: Game) {
    $('#bagBtn').innerHTML = img('bag'); $('#mute').innerHTML = img('sound'); $('.atk').innerHTML = img('sword'); const keys: Record<Ability, string> = { dash: '␣', whirl: 'Q', slam: 'E', wave: 'R' }; keys.dash = 'Rom';
    for (const a of ['dash', 'whirl', 'slam', 'wave'] as const) { const b = $(`[data-act=${a}]`); b.innerHTML = `${img(a)}<span class="cd" style="transform:scaleY(0)"></span><span class="n"></span><span class="k">${keys[a]}</span>`; this.cds.push([a, b, b.querySelector('.cd')!, b.querySelector('.n')!, 0]); }
    $('#keys').innerHTML = g.input.touch ? 'Venstre tommel styrer. Hold sverdet inne for å slå i kombo.' : 'WASD styrer, museknapp slår, mellomrom bykser<br>Q virvelvind, E himmelfall, R månebue, I sekk'; $('#mute').classList.toggle('off', g.save.mute); $('#mute').onclick = () => { g.save.mute = !g.save.mute; g.snd.mute(g.save.mute); $('#mute').classList.toggle('off', g.save.mute); store(g.save); };
    $('#play').onclick = () => { $('#title').classList.add('hide'); $('#hud').classList.remove('hide'); g.snd.unlock(); if (g.input.touch) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); g.start(); }; $('#again').onclick = () => { $('#dead').classList.add('hide'); document.body.classList.remove('fallen'); g.reset(); };
    g.onEvent = (e, d) => this.event(e, d); this.resize(); $('#inv').addEventListener('click', (e) => this.click(e));
    // pointerdown, not click: the tap that opens the panel also delivers a click on the backdrop.
    $('#inv').addEventListener('pointerdown', (e) => { if (e.target === e.currentTarget) this.toggle(); });
  }
  resize() { const r = Math.min(devicePixelRatio || 1, 2); this.o.width = innerWidth * r; this.o.height = innerHeight * r; this.x.setTransform(r, 0, 0, r, 0, 0); }
  private event(e: string, d: unknown) {
    if (e === 'wave') { const w = d as { n: number; king: boolean }; this.banner(w.king ? 'Slimkongen' : `Bølge ${w.n}`, w.king ? 'Bakken skjelver' : ''); } else if (e === 'clear') this.banner('Lysningen er stille', `Bølge ${d} klarert`); else if (e === 'level') this.banner(`Nivå ${d}`, 'Mer liv, hardere slag'); else if (e === 'streak') { $('#streak').textContent = `${d} drept på rad`; $('#streak').classList.add('on'); this.sT = 1.4; }
    else if (e === 'toast') { const t = d as { t: string; c: string }; this.feed(`<span style="color:${t.c}">${t.t}</span>`); } else if (e === 'loot') { const l = d as { it: Item; better: boolean; worn: boolean }; this.feed(`${itemImg(l.it)}<span style="color:${RARITY[l.it.rar].col}">${l.it.name}</span>${l.worn ? '<em>tatt på</em>' : l.better ? '<em>bedre</em>' : ''}`); if (!l.worn) $('#bagBtn').classList.add('new'); }
    else if (e === 'dead') { const w = d as { wave: number; kills: number }; $('#deadTxt').textContent = `Bølge ${w.wave}, ${w.kills} slimer kuttet opp. Utstyret ditt har du fortsatt.`; $('#dead').classList.remove('hide'); document.body.classList.add('fallen'); }
  }
  private banner(t: string, s: string) { const b = $('#banner'); b.innerHTML = `${t}<small>${s}</small>`; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
  private feed(h: string) { const f = $('#feed'), e = document.createElement('div'); e.innerHTML = h; f.append(e); while (f.children.length > 5) f.firstElementChild!.remove(); setTimeout(() => e.classList.add('out'), 2600); setTimeout(() => e.remove(), 3050); }
  private set(k: string, v: unknown, f: () => void) { if (this.last[k] !== v) { this.last[k] = v; f(); } }
  toggle() { const v = $('#inv'), open = v.classList.toggle('hide'); this.g.paused = !open; if (!open) { this.sel = null; $('#bagBtn').classList.remove('new'); this.draw(); } this.g.snd.play('ui'); }
  close() { if (!$('#inv').classList.contains('hide')) this.toggle(); }

  update(dt: number) {
    const g = this.g, s = g.save, p = Math.max(0, g.hp / g.maxHp).toFixed(3); this.set('hp', p + g.maxHp, () => { document.querySelectorAll<HTMLElement>('.hp i').forEach((i) => (i.style.transform = `scaleX(${p})`)); $('.hp b').textContent = `${Math.ceil(g.hp)} / ${g.maxHp}`; }); this.set('xp', `${s.xp}/${g.need}`, () => { $('.xp .val').style.transform = `scaleX(${s.xp / g.need})`; $('#lvl').textContent = `${s.lvl}`; });
    this.set('pu', `${s.gold},${s.mats.gel},${s.mats.core},${s.mats.herb}`, () => ($('#purse').innerHTML = `<span>${img('coin')}${s.gold}</span>` + (['gel', 'core', 'herb'] as Mat[]).filter((m) => s.mats[m]).map((m) => `<span>${img(m)}${s.mats[m]}</span>`).join(''))); this.set('wv', `${g.wave}|${g.left}`, () => ($('#wave').innerHTML = g.wave ? `Bølge ${g.wave}<small>${g.left} slim igjen</small>` : ''));
    const b = g.boss; this.set('bs', b ? (b.hp / b.max).toFixed(3) : '', () => { $('#boss').classList.toggle('on', !!b); if (b) document.querySelectorAll<HTMLElement>('#boss i').forEach((i) => (i.style.transform = `scaleX(${Math.max(0, b.hp / b.max)})`)); });
    for (const c of this.cds) { const v = g.cd[c[0]]; if (v > 0 || c[4] > 0) { c[2].style.transform = `scaleY(${v / COOLDOWN[c[0]]})`; c[3].textContent = v > 0.95 ? `${Math.ceil(v)}` : ''; if (v <= 0) { c[1].classList.remove('rdy'); void c[1].offsetWidth; c[1].classList.add('rdy'); } } c[4] = v; } if ((this.sT -= dt) < 0) $('#streak').classList.remove('on'); this.overlay();
  }
  private overlay() {
    const x = this.x, g = this.g; x.clearRect(0, 0, innerWidth, innerHeight); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'miter'; const S = Math.max(17, Math.min(innerWidth, innerHeight) * 0.036);
    for (const d of g.loot.drops) { if (!d.it || !d.land || (d.it.rar === 0 && g.loot.drops.length > 12)) continue; this.g.pipe.toScreen(d.m.position, this.tmp); const y = this.tmp.y - 30, c = RARITY[d.it.rar].col; x.font = `400 ${Math.round(S * 0.76)}px "Jersey 15"`; const w = x.measureText(d.it.name).width + 12; x.fillStyle = '#0a1010c8'; x.fillRect(this.tmp.x - w / 2, y - S * 0.52, w, S * 1.04); x.fillStyle = c; x.fillText(d.it.name, this.tmp.x, y + 1); }
    for (const p of g.pops) { g.pipe.toScreen(p.p, this.tmp); const k = p.t < 0.08 ? 1.45 - p.t * 5.6 : 1; x.globalAlpha = Math.min(1, (p.life - p.t) * 5); x.font = `400 ${Math.round(S * p.size * k)}px "Jersey 15"`; x.lineWidth = Math.max(3, S * 0.2); x.strokeStyle = '#120c0c'; x.strokeText(p.txt, this.tmp.x, this.tmp.y); x.fillStyle = p.col; x.fillText(p.txt, this.tmp.x, this.tmp.y); } x.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ inventory panel
  private slot(it: Item | undefined, id: string, ghost?: string) { if (!it) return `<div class="sl ${ghost ? 'e' : ''}">${ghost ? img(ghost) : ''}</div>`; const cur = this.g.save.eq[it.slot]; return `<button class="sl ${this.sel === it ? 'sel' : ''}" data-i="${id}" aria-label="${it.name}" style="--c:${RARITY[it.rar].col}">${itemImg(it)}${cur !== it && score(it) > (cur ? score(cur) : 0) ? '<u>▲</u>' : ''}${it.up ? `<s>+${it.up}</s>` : ''}</button>`; }
  private draw() {
    const g = this.g, s = g.save, st = g.stats, sel = this.sel, worn = sel && s.eq[sel.slot] === sel; const row = (a: string, b: string) => `<span>${a}</span><b>${b}</b>`; let det = '<span class="sub">Velg en ting for å se den nærmere.</span>';
    if (sel) { const cur = worn ? undefined : s.eq[sel.slot]; const keys = [...new Set([...Object.keys(sel.stats), ...Object.keys(cur?.stats ?? {})])] as Stat[]; const f = (n: number) => String(Math.round(n * 10) / 10).replace('.', ','); const u = upCost(sel), v = salvage(sel);
      det = `<h3 style="color:${RARITY[sel.rar].col}">${sel.name}${sel.up ? ` +${sel.up}` : ''}</h3><div class="sub">${RARITY[sel.rar].name} ${SLOT_NAME[sel.slot].toLowerCase()}, nivå ${sel.lvl}</div>${keys.map((k) => { const a = statOf(sel, k), d = a - (cur ? statOf(cur, k) : 0); return `<div>${STAT_NAME[k].startsWith('%') ? `+${f(a)}${STAT_NAME[k]}` : `+${f(a)} ${STAT_NAME[k].toLowerCase()}`}${cur && Math.abs(d) > 0.05 ? ` <span class="${d > 0 ? 'up' : 'dn'}">(${d > 0 ? '+' : '−'}${f(Math.abs(d))})</span>` : ''}</div>`; }).join('')}${sel.uniq ? `<div class="un">${UNIQUE[sel.uniq].text}</div>` : ''}
      <div class="row"><button data-a="${worn ? 'off' : 'on'}">${worn ? 'Ta av' : 'Ta på'}</button><button data-a="up" ${g.canUp(sel) ? '' : 'disabled'}>${sel.up >= 10 ? 'Fullt oppgradert' : `Oppgrader: ${u.gold} gull, ${u.gel} gelé${u.core ? `, ${u.core} kjerne` : ''}`}</button>${worn ? '' : `<button data-a="sc">Knus: ${v.gel} gelé${v.core ? `, ${v.core} kjerne` : ''}, ${v.gold} gull</button>`}</div>`; }
    $('#inv').innerHTML = `<div class="pan"><div class="hd"><span>Sekk og utstyr</span><button data-a="x" aria-label="Lukk">✕</button></div><div class="mats"><span>${img('coin')}${s.gold} gull</span>${(['gel', 'core', 'herb'] as Mat[]).map((m) => `<span>${img(m)}${s.mats[m]} ${MAT_NAME[m].toLowerCase()}</span>`).join('')}<button data-a="brew" ${s.mats.herb >= 3 && g.hp < g.maxHp ? '' : 'disabled'}>Brygg 3 månegress til halvt liv</button></div>
      <div class="cols"><div><div class="eqs">${SLOTS.map((k) => this.slot(s.eq[k], 'e:' + k, k)).join('')}</div><div class="st">${row('Skade', st.dmg.toFixed(0))}${row('Liv', `${g.maxHp}`)}${row('Rustning', st.armor.toFixed(0))}${row('Kritisk', `${st.crit.toFixed(0)} %`)}${row('Fart', `+${st.speed.toFixed(0)} %`)}${row('Beste bølge', `${s.best}`)}</div></div><div><div class="bagg">${Array.from({ length: BAG }, (_, i) => this.slot(s.bag[i], 'b:' + i)).join('')}</div>${s.bag.some((i) => i.rar === 0) ? '<div class="row"><button data-a="junk">Knus alle vanlige</button></div>' : ''}</div></div><div class="det">${det}</div></div>`;
  }
  private click(e: Event) {
    const g = this.g, s = g.save, el = (e.target as HTMLElement).closest<HTMLElement>('[data-i],[data-a]'); if (!el) { return; } const i = el.dataset.i, a = el.dataset.a; g.snd.play('ui'); if (a === 'x') return this.toggle(); if (i) { const [t, k] = i.split(':'); this.sel = (t === 'e' ? s.eq[k as Item['slot']] : s.bag[+k]) ?? null; }
    if (a === 'junk') { s.bag.filter((q) => q.rar === 0).forEach((q) => g.scrap(q)); this.sel = null; } if (a === 'brew') g.brew(); if (this.sel) { if (a === 'on') g.equip(this.sel); if (a === 'off') g.unequip(this.sel.slot); if (a === 'up') g.upgrade(this.sel); if (a === 'sc') { g.scrap(this.sel); this.sel = null; } } const sc = $('.pan').scrollTop; this.draw(); $('.pan').scrollTop = sc;
  }
}
