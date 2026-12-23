import { perks, trade } from './perks';
import { keyName } from './input';
import { AFFIX } from '../entities/enemy';
import { BLESSINGS, FEATS } from '../world/feats';
import { melee } from '../combat/weapons';
import { isNest } from '../entities/nests';
import { ABILITIES } from '../game/data';
import { chargesOf, formCd, formOf, FUSE_REST, FUSE_WINDOW, fuseOf, ultOf } from '../game/spells';
import type { Game } from '../game/game';
import type { Hero } from '../game/hero';
import { HEAT, heatOf } from '../game/thrill';
import { RARITY, xpNeed, type Item, type Mat } from '../game/items';
import { cooldown, STYLE, STYLE_TXT, styleOf } from '../game/stats';
import type { MapDef } from '../world/maps';
import { heightAt } from '../world/terrain';
import { SPOTS } from '../world/town';
import { GOAL } from '../world/zones';
import { Chart, guide } from './chart';
import { CLASS } from './classes';
import { img, itemIconSoon } from './icons';
import { reveal } from './reveal';
import { StepsHud } from './steps-hud';
import { doorOpen, SLOT_AT, slotOpen } from '../game/steps';
import './thrill.css';
import { Wayfinder } from './wayfinding';

export const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
/** What a streak is called, step by step. The numbers are HEAT in game/thrill.ts. */
const HOT = ['Kindled', 'Burning', 'Blazing', 'Radiant', 'Lightbringer'];
export const EMOTES = ['Gather here!', "Freeze them, I'll shatter!", 'Help!', 'Well done!'];
/** The typeface of the menus, for text drawn on a canvas. */
export const UI_FONT = "'Alegreya Sans', 'Segoe UI', sans-serif";

/** Everything drawn on top of the fight. */
export class Hud {
  private x: CanvasRenderingContext2D;
  private last: Record<string, unknown> = {};
  private tmp = { x: 0, y: 0 };
  private sT = 0;
  private sayT = 0;
  private flowT = 0;
  private flow = 0;
  private bubbles = new Map<Hero, { t: number; txt: string }>();
  private rdy: Record<string, number> = {};
  private chart = new Chart();
  private way: Wayfinder;
  private steps: StepsHud;
  /** Middle and radius of the round map. */
  private spot = { x: 0, y: 0, r: 0 };
  /** Words and numbers drawn once and then stamped. Outlined text is slow to draw on phones. */
  private stamps = new Map<string, HTMLCanvasElement>();
  private blank = false;
  constructor(private g: Game) {
    this.x = $<HTMLCanvasElement>('#over').getContext('2d')!;
    this.way = new Wayfinder(g);
    this.steps = new StepsHud(g, () => this.keys());
    $('#menuBtn').innerHTML = img('gear');
    $('#bagBtn').innerHTML = img('bag');
    $('#chatBtn').innerHTML = img('chat');
    $('#emotes').innerHTML = EMOTES.map((t, i) => `<button data-e="${i}">${t}</button>`).join('');
    $('#emotes').addEventListener('pointerdown', (e) => {
      const n = (e.target as HTMLElement).dataset.e;
      if (n) this.emote(+n);
    });
    $('#near').addEventListener('click', (e) => e.preventDefault());
    this.resize();
    this.keys();
  }
  resize() {
    const o = $<HTMLCanvasElement>('#over'),
      r = Math.min(devicePixelRatio || 1, 2);
    o.width = innerWidth * r;
    o.height = innerHeight * r;
    this.stamps.clear();
    this.x.setTransform(r, 0, 0, r, 0, 0);
    this.place();
  }
  /** Low screens get the map beside the buttons, all others below them. */
  private place() {
    const b = $('#top').getBoundingClientRect(),
      low = innerHeight <= 480,
      m = low || innerWidth <= 760 ? 46 : 68;
    this.spot = low ? { x: b.left - 14 - m, y: b.top + m, r: m } : { x: b.right - m, y: b.bottom + 14 + m, r: m };
  }
  /** Fill in the picture of an item when it is ready. The game never waits for it. */
  private picture(box: HTMLElement, it: Item) {
    const m = box.querySelector('img')!;
    void itemIconSoon(this.g.pipe, it, this.g.save.cls)
      .then((u) => (m.src = u))
      .catch(() => {});
  }
  emote(n: number) {
    $('#emotes').classList.add('hide');
    this.g.emit({ t: 'emote', p: this.g.me.id, n });
  }
  toggleEmotes() {
    if (this.g.coop) $('#emotes').classList.toggle('hide');
  }
  /** Rebuild the ability bar after a change of hero, loadout or controller. */
  keys() {
    const g = this.g,
      pad = g.input.mode === 'pad',
      cls = CLASS[g.save.cls],
      K: Record<string, string> = pad
        ? { dash: 'A', heavy: 'LT', a0: 'RB', a1: 'B', a2: 'Y', ult: 'RT', potion: 'LB' }
        : Object.fromEntries(['dash', 'heavy', 'a0', 'a1', 'a2', 'ult', 'potion'].map((a) => [a, keyName(g.input.code(a))])),
      ic: Record<string, string> = {
        dash: cls.dash,
        a0: g.char.slots[0],
        a1: g.char.slots[1],
        a2: g.char.slots[2],
        ult: ultOf(g.char, g.save.cls),
        potion: 'potion',
        heavy: cls.heavy ?? (melee(g.me) ? 'heavy' : 'ray'),
        attack: cls.hit,
      };
    for (const a in ic) {
      const b = $(`#acts [data-act=${a}]`),
        arrow = b.querySelector('.aim');
      b.innerHTML = `${ic[a] ? img(ic[a]) : ''}<span class="cd" style="transform:scaleY(0)"></span><span class="n"></span>${K[a] ? `<span class="k">${K[a]}</span>` : ''}`;
      if (arrow) b.append(arrow);
      const i = ['a0', 'a1', 'a2', 'ult'].indexOf(a),
        shut = i >= 0 && !slotOpen(g.save, i);
      b.classList.toggle('empty', !ic[a]);
      b.classList.toggle('shut', shut);
      if (shut) b.insertAdjacentHTML('beforeend', `<span class="at">${img('lock')}<b>Lv ${SLOT_AT[i]}</b></span>`);
    }
    this.last = {};
  }
  private set(k: string, v: unknown, f: () => void) {
    if (this.last[k] !== v) {
      this.last[k] = v;
      f();
    }
  }

  // ---- messages
  banner(t: string, s = '', c = '', k = '') {
    const b = $('#banner');
    b.className = k;
    b.innerHTML = `<b${c ? ` style="color:${c}"` : ''}>${t}</b><small>${s}</small>`;
    b.classList.remove('go');
    void b.offsetWidth;
    b.classList.add('go');
  }
  /** Kills in a row, how hot the lantern burns, and a fuse that shows how long there is to find the next one. */
  private streak(n: number) {
    if (n < 4) return;
    const e = $('#streak'),
      h = heatOf(n),
      was = +(e.dataset.h ?? 0),
      next = HEAT[h];
    e.classList.remove('paid', 'bump', 'up');
    e.dataset.h = `${h}`;
    e.querySelector('b')!.textContent = `${n}`;
    e.querySelector('span')!.textContent = h ? HOT[h - 1] : 'in a row';
    e.querySelector('small')!.textContent = next ? `${next - n} to ${HOT[h]}` : 'As hot as it gets';
    void e.offsetWidth;
    e.classList.add(h > was && n > 4 ? 'up' : 'bump');
  }
  say(t: string, c = '#fff') {
    const e = $('#say');
    e.textContent = t;
    e.style.color = c;
    e.classList.remove('on');
    void e.offsetWidth;
    e.classList.add('on');
    this.sayT = 3.2 + t.length * 0.045;
  }
  feed(h: string) {
    const f = $('#feed'),
      e = document.createElement('div');
    e.innerHTML = h;
    f.append(e);
    while (f.children.length > 5) f.firstElementChild!.remove();
    setTimeout(() => e.classList.add('out'), 2800);
    setTimeout(() => e.remove(), 3250);
    return e;
  }
  /** Big title for a new place, a boss or a victory. */
  card(d: { t: string; s: string; k: string; c: string; n?: string }) {
    const e = $('#card');
    e.className = d.k;
    e.style.setProperty('--c', d.c);
    e.innerHTML = `<em>${d.n || (d.k === 'boss' ? 'A shadow awakens' : d.k === 'win' ? 'The lanterns burn again' : 'Mission')}</em><b>${[...d.t].map((ch, i) => `<i style="animation-delay:${i * 0.035}s">${ch === ' ' ? '&nbsp;' : ch}</i>`).join('')}</b><span>${d.s}</span>`;
    void e.offsetWidth;
    e.classList.add('go');
  }
  event(e: string, d: unknown) {
    const g = this.g;
    this.steps.event(e, d);
    if (e === 'wave') {
      const w = d as { n: number; of: number; cursed: boolean };
      if (w.cursed) this.banner('Cursed fight', 'There are many, and they are angry', '#ff8a8a');
      else if (g.map.def.journey?.zones[g.quest.i]?.goal === 'hunt') {
        if (w.n === w.of) this.banner('The guardian is coming', 'Defeat it and the place is yours', '#ffb84a');
      } else if (w.of > 1 && w.n > 1) this.banner(`Wave ${w.n} of ${w.of}`, w.n === w.of ? 'The last one here' : '');
    } else if (e === 'clear') {
      const J = g.map.def.journey!,
        next = J.zones[(d as number) + 1];
      this.banner('The lantern is lit', next ? `The way to ${next.name} is open` : 'Something big is stirring', '#ffe08a');
    } else if (e === 'zone') {
      const q = d as { i: number; s: string },
        z = g.map.def.journey?.zones[q.i];
      if (z && q.s === 'do') this.banner(z.name, `${GOAL[z.goal].t}. ${GOAL[z.goal].s}.`);
    } else if (e === 'side') {
      const q = d as { i: number; s: number },
        c = g.map.def.journey!.sides[q.i];
      this.banner(c.name, q.s ? 'The treasure is yours' : 'Someone guards what lies here', q.s ? '#ffe08a' : '#d8a8ff');
    } else if (e === 'feat') {
      const q = d as { t: string; s: string; c: string };
      this.banner(q.t, q.s && `${q.s}.`, q.c);
    } else if (e === 'level') {
      const r = d as { from: number; to: number; hp: number; dmg: number },
        n = r.to - r.from;
      this.banner(
        `Level ${r.to}`,
        `<i>+${r.hp} health</i><i>+${Math.max(1, Math.round(r.dmg))} damage</i><i>${n > 1 ? `${n} talent points` : 'New talent point'}</i>`,
        '#ffe08a',
        'level',
      );
    } else if (e === 'streak') this.streak(d as number);
    else if (e === 'streakend') {
      const b = $('#streak');
      b.classList.add('paid');
      b.querySelector('span')!.textContent = 'Paid in coins';
      this.sT = 1.8;
    } else if (e === 'friend') {
      const f = d as { who: string; what: string; c: string };
      this.feed(`<span style="color:${f.c}"><b>${esc(f.who)}</b> ${esc(f.what)}!</span>`);
    } else if (e === 'say') {
      const s = d as { t: string; c: string };
      this.say(s.t, s.c);
    } else if (e === 'toast') {
      const t = d as { t: string; c: string };
      this.feed(`<span style="color:${t.c}">${t.t}</span>`);
    } else if (e === 'loot') {
      const it = d as Item;
      const row = this.feed(
        `<img alt="" style="filter:drop-shadow(0 0 3px ${RARITY[it.rar].col})"><span><b style="color:${RARITY[it.rar].col}">${esc(it.name)}</b>${perks(
          it,
        )
          .map((p) => `<small class="${p.deal ? 'deal' : ''}">${p.t}</small>`)
          .join('')}</span>`,
      );
      this.picture(row, it);
      // Its own box says more than the words that announced it
      if (it.uniq) $('#banner').classList.remove('go');
      reveal(g, it);
      $('#bagBtn').classList.add('new');
    } else if (e === 'offer') {
      const it = d as Item | null,
        b = $('#quick');
      b.classList.toggle('hide', !it);
      if (it) {
        b.style.setProperty('--c', RARITY[it.rar].col);
        b.innerHTML = `<img alt=""><span><b>${esc(it.name)}</b>${trade(it, g.char.eq[it.slot])}</span><kbd>${g.input.mode === 'pad' ? '◀' : keyName(g.input.code('wear'))}</kbd>`;
        this.picture(b, it);
      }
    } else if (e === 'legend') this.banner('Legendary!', 'Look for the orange beam', '#ffb45a', 'legend');
    else if (e === 'near') {
      const n = d as { txt: string } | null,
        b = $('#near');
      b.classList.toggle('hide', !n);
      if (n) b.innerHTML = `<kbd>${g.input.mode === 'pad' ? '▲' : keyName(g.input.code('use'))}</kbd>${n.txt}`;
    } else if (e === 'emote') {
      const v = d as { h: Hero; n: number };
      this.bubbles.set(v.h, { t: 3.4, txt: EMOTES[v.n] ?? '' });
      g.snd.play('tick', 0.8);
    } else if (e === 'flow') {
      this.flow = d as number;
      this.flowT = 0.8;
    } else if (e === 'nope') {
      g.snd.play('wrong', 0.25);
      const i = g.char.slots.indexOf(d as string),
        b = $(`#acts [data-act=${i >= 0 ? 'a' + i : 'ult'}]`);
      b.classList.remove('nope');
      void b.offsetWidth;
      b.classList.add('nope');
    } else if (e === 'boss') {
      $('#boss span').textContent = (d as MapDef).bossName;
      $('#boss').style.setProperty('--c', (d as MapDef).colour);
    } else if (e === 'win') this.say('Pick up what you want. The portal home is open.', '#ffe08a');
    else if (e === 'party') this.last.pt = null;
    else if (e === 'map') {
      $('#say').classList.remove('on');
      $('#feed').innerHTML = '';
    }
  }

  update(dt: number) {
    const g = this.g,
      s = g.save,
      c = g.char,
      h = g.me,
      p = Math.max(0, h.hp / h.max).toFixed(3);
    this.set('hp', `${p}|${h.max}|${Math.ceil(h.shield)}`, () => {
      document.querySelectorAll<HTMLElement>('.hp .val,.hp .lag').forEach((i) => (i.style.transform = `scaleX(${p})`));
      $('.hp .sh').style.transform = `scaleX(${Math.min(1, h.shield / h.max)})`;
      $('.hp b').textContent = `${Math.ceil(h.hp)} / ${h.max}`;
    });
    this.set('xp', `${c.xp}/${c.lvl}`, () => {
      $('.xp .val').style.transform = `scaleX(${c.xp / xpNeed(c.lvl)})`;
      $('#lvl').textContent = `${c.lvl}`;
    });
    this.set(
      'pu',
      `${s.gold},${s.mats.gel},${s.mats.core},${s.early},${s.unlocked}`,
      () =>
        ($('#purse').innerHTML =
          `<span>${img('coin')}${s.gold}</span>` +
          (['gel', 'core'] as Mat[])
            .filter((m) => s.mats[m] && doorOpen(s, 'forge'))
            .map((m) => `<span>${img(m)}${s.mats[m]}</span>`)
            .join('')),
    );
    this.set('mode', g.mode + g.coop, () => {
      document.body.dataset.mode = g.mode;
      $('#chatBtn').classList.toggle('hide', !g.coop);
      this.place();
    });
    const task = this.task();
    this.set('wv', task, () => ($('#wave').innerHTML = task));
    const b = g.bossE;
    this.set('bs', b ? (b.hp / b.max).toFixed(3) + (b.shield > 0) + (b.vuln > 0) + g.cine.on : '', () => {
      const e = $('#boss');
      e.classList.toggle('on', !!b && !g.cine.on);
      e.classList.toggle('shield', !!b && b.shield > 0);
      e.classList.toggle('vuln', !!b && b.vuln > 0);
      if (b) document.querySelectorAll<HTMLElement>('#boss i').forEach((i) => (i.style.transform = `scaleX(${Math.max(0, b.hp / b.max)})`));
    });
    // the riddle a boss has set, and how long is left of it
    const tr = b && !g.cine.on ? g.trial : null;
    this.set('tr', tr ? tr.x : '', () => {
      $('#boss').classList.toggle('trialing', !!tr);
      if (tr) $('#boss .trial b').textContent = tr.x;
    });
    const left = tr ? Math.max(0, (tr.end - g.time) / tr.d) : 0;
    this.set('tk', left.toFixed(3) + (left < 0.3), () => {
      $('#boss .trial i').style.transform = `scaleX(${left})`;
      $('#boss .trial').classList.toggle('late', left < 0.3);
    });
    this.set('fu', b ? String(g.fury) : '', () => ($('#boss em').textContent = b && g.fury ? `Enraged x${g.fury}` : ''));
    // ability bar
    const slot = (a: string, left: number, total: number, n: string) => {
      const e = $(`#acts [data-act=${a}]`),
        k = total ? Math.min(1, left / total) : 0;
      this.set('cd' + a, `${k.toFixed(2)}|${n}`, () => {
        (e.querySelector('.cd') as HTMLElement).style.transform = `scaleY(${k})`;
        e.querySelector('.n')!.textContent = n;
      });
      if (left <= 0 && (this.rdy[a] ?? 0) > 0) {
        e.classList.remove('rdy');
        void e.offsetWidth;
        e.classList.add('rdy');
      }
      this.rdy[a] = left;
    };
    slot('dash', h.dashes > 0 ? 0 : h.dashT, 1.05, h.dashes > 1 ? `${h.dashes}` : '');
    c.slots.forEach((id, i) => {
      if (!id) return;
      const f = formOf(c, id),
        n = chargesOf(id, f),
        T = cooldown(id, h.sheet.rank(id), h.sheet.s.cdr) * formCd(id, f),
        cd = h.cd[id] ?? 0,
        l = Math.max(0, cd - T * (n - 1)),
        left = n - Math.ceil(cd / T - 0.001);
      slot('a' + i, l, T, l > 0.95 ? `${Math.ceil(l)}` : n > 1 && left > 0 ? `${left}` : '');
      // Lights up when this ability would finish a formula
      const k =
        slotOpen(s, i) &&
        doorOpen(s, 'runes') &&
        g.spark &&
        g.time - g.spark.at < FUSE_WINDOW &&
        g.time - g.fuseAt > FUSE_REST &&
        fuseOf(g.spark.el, ABILITIES[id].el);
      this.set('fz' + i, !!k && l <= 0, () => $(`#acts [data-act=a${i}]`).classList.toggle('sp-fuse', !!k && l <= 0));
    });
    const herbs = g.drinks;
    slot('potion', Math.max(0, g.control.potionCd), 6, `${herbs}`);
    this.set('po', herbs > 0, () => $('#potion').classList.toggle('none', herbs <= 0));
    this.set('ul', Math.floor(h.ult), () => {
      const e = $('#acts .ult');
      e.style.setProperty('--u', `${h.ult}%`);
      e.classList.toggle('full', h.ult >= 100);
    });
    // The cuts a rogue has gathered, on the button that spends them
    const cap = h.pointCap,
      cuts = Math.floor(h.points);
    this.set('cuts', `${cuts}/${cap}`, () => {
      const e = $('#acts [data-act=heavy]');
      let row = e.querySelector('.cuts');
      if (!cap) return row?.remove();
      if (!row) {
        row = document.createElement('span');
        row.className = 'cuts';
        e.append(row);
      }
      row.innerHTML = Array.from({ length: cap }, (_, i) => `<i class="${i < cuts ? 'f' : ''}"></i>`).join('');
      row.classList.toggle('full', cuts >= cap);
    });
    // style meter
    const q = styleOf(h.style);
    this.set('st', q, () => {
      const e = $('#style');
      e.classList.toggle('on', q > 0);
      e.dataset.r = `${q}`;
      if (q) {
        $('#style b').textContent = STYLE[q];
        $('#style span').textContent = STYLE_TXT[q];
        e.classList.remove('bump');
        void e.offsetWidth;
        e.classList.add('bump');
      }
    });
    this.set('sb', Math.round(h.style), () => {
      const lo = q ? 8 + 22 * Math.pow(q - 1, 1.25) : 0,
        hi = 8 + 22 * Math.pow(q, 1.25);
      $('#style u').style.transform = `scaleX(${Math.max(0, Math.min(1, (h.style - lo) / (hi - lo)))})`;
    });
    const mates = [...g.heroes.values()].filter((o) => o !== h);
    this.set(
      'pt',
      mates.map((o) => `${o.id}${o.name}${Math.round((o.hp / o.max) * 40)}${o.alive}${o.away}${o.lvl}`).join(),
      () =>
        ($('#party').innerHTML = mates
          .map(
            (o) =>
              `<div class="${o.away ? 'away' : o.alive ? '' : 'down'}">${img(CLASS[o.cls].hit)}<span>${esc(o.name)}<small>${o.lvl}</small></span><i><u style="transform:scaleX(${Math.max(0, o.hp / o.max)})"></u></i></div>`,
          )
          .join('')),
    );
    this.steps.update(dt);
    this.sT -= dt;
    const lit = g.streak >= 4 && g.mode === 'run';
    this.set('so', lit || this.sT > 0, () => $('#streak').classList.toggle('on', lit || this.sT > 0));
    if (lit)
      this.set('sf', Math.round(g.thrill.fuse * 50), () => ($<HTMLElement>('#streak u').style.transform = `scaleX(${g.thrill.fuse})`));
    if ((this.sayT -= dt) < 0) $('#say').classList.remove('on');
    this.flowT -= dt;
    this.overlay(dt);
  }

  /** Where we are and what is left to do here, for the top of the screen. */
  private task() {
    const g = this.g,
      J = g.map.def.journey,
      two = (a: string, b: string) => `${a}<small>${b}</small>`;
    if (g.mode !== 'run' || !J || g.bossE || g.won) return '';
    const to = guide(g),
      z = J.zones[g.quest.i],
      f = g.feats.now;
    if (f) {
      const s = f.end ? `${Math.max(0, Math.ceil(f.end - g.time))} s left` : '',
        n = f.k === 'wisps' || f.k === 'seal' || (f.k === 'runes' && f.c) ? `${f.c} of ${f.n}` : '';
      return two(FEATS[f.k].task, [n, s].filter(Boolean).join(', ') || (f.k === 'runes' ? 'Watch the order' : 'Only one of them'));
    }
    if (to) return two(z ? z.name : 'Final fight', to.far > 0 ? `${Math.ceil(to.far / 5) * 5} m to go` : 'You are here');
    if (!z) return '';
    if (z.goal === 'hold') {
      const n = `${Math.floor(g.prog * 100)}%`;
      return g.hold?.in ? two('Hold out in the ring', `The flame grows, ${n}`) : two('Stand in the ring', `The flame fades, ${n}`);
    }
    if (z.goal === 'nests' && g.nests) return two('Destroy the nests', `${g.nests} left`);
    if (z.goal === 'hunt') return two(g.wave < z.n ? 'Lure out the guardian' : 'Defeat the guardian', `${g.left} left`);
    return two(
      z.goal === 'waves' ? `Wave ${Math.max(1, g.wave)} of ${z.n}` : 'Clear them out',
      g.left ? `${g.left} left` : 'The next wave is gathering',
    );
  }

  private text(t: string, x: number, y: number, size: number, col: string, edge = '#120c0c') {
    // Sizes are drawn in steps of four and scaled the last bit, so growing numbers reuse the same stamp.
    const px = Math.ceil(size / 4) * 4,
      key = `${px}|${col}|${edge}|${t}`,
      r = Math.min(devicePixelRatio || 1, 2);
    let s = this.stamps.get(key);
    if (!s) {
      const font = `800 ${px}px ${UI_FONT}`,
        line = Math.max(3, px * 0.2),
        c = (s = document.createElement('canvas')).getContext('2d')!;
      this.x.font = font;
      s.width = Math.ceil((this.x.measureText(t).width + line * 2 + 2) * r);
      s.height = Math.ceil((px * 1.2 + line * 2) * r);
      c.scale(r, r);
      c.font = font;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = line;
      c.strokeStyle = edge;
      c.strokeText(t, s.width / r / 2, s.height / r / 2);
      c.fillStyle = col;
      c.fillText(t, s.width / r / 2, s.height / r / 2);
      if (this.stamps.size >= 240) this.stamps.delete(this.stamps.keys().next().value!);
    } else this.stamps.delete(key);
    // Most recently used last, so the oldest is the one to go.
    this.stamps.set(key, s);
    const k = size / px / r,
      w = s.width * k,
      h = s.height * k;
    this.x.drawImage(s, x - w / 2, y - h / 2, w, h);
  }
  private overlay(dt: number) {
    const x = this.x,
      g = this.g,
      P = g.pipe,
      q = this.tmp;
    if (g.mode !== 'town' || g.cine.on) this.way.hide();
    if (!this.blank) x.clearRect(0, 0, innerWidth, innerHeight);
    this.blank = g.mode === 'title';
    if (this.blank) return;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'miter';
    const S = Math.max(17, Math.min(innerWidth, innerHeight) * 0.036),
      at = { x: 0, y: 0, z: 0 } as { x: number; y: number; z: number },
      put = (px: number, py: number, pz: number) => {
        at.x = px;
        at.y = py;
        at.z = pz;
        return P.toScreen(at as never, q);
      };
    if (!g.cine.on) {
      // enemies: small bars once they are hurt, names for the dangerous ones
      for (const e of g.enemies) {
        if (e.away || e.def.boss) continue;
        const hurt = e.hp < e.max * 0.995;
        if (!hurt && !e.affix) continue;
        put(e.pos.x, e.top + 0.25, e.pos.z);
        const w = Math.round(S * (e.affix ? 2.4 : 1.5)),
          k = Math.max(0, e.hp / e.max),
          X = Math.round(q.x - w / 2),
          Y = Math.round(q.y);
        x.fillStyle = '#0a0a0ecc';
        x.fillRect(X - 1, Y - 1, w + 2, 5);
        x.fillStyle = e.frozen > 0 ? '#8fe4ff' : e.sunder > 0 ? '#e59aff' : e.affix ? '#ffb84a' : '#e2483c';
        x.fillRect(X, Y, Math.round(w * k), 3);
        if (e.affix) this.text(e.title, q.x, Y - S * 0.5, S * 0.72, AFFIX[e.affix].col);
      }
      for (const d of g.loot.drops) {
        if (!d.it || !d.land || (d.it.rar === 0 && g.loot.drops.length > 14)) continue;
        const p = d.m.position;
        put(p.x, p.y + 0.75, p.z);
        const up = g.better(d.it),
          t = d.it.name;
        x.font = `800 ${Math.round(S * 0.74)}px ${UI_FONT}`;
        const w = x.measureText(t).width + 12;
        x.fillStyle = '#0a0d12c8';
        x.fillRect(q.x - w / 2, q.y - S * 0.5, w, S);
        x.fillStyle = RARITY[d.it.rar].col;
        x.fillRect(q.x - w / 2, q.y + S * 0.42, w, 2);
        x.fillText(t, q.x, q.y);
        if (up) {
          const ax = q.x - w / 2 - S * 0.42;
          x.fillStyle = '#0a0d12c8';
          x.fillRect(ax - S * 0.42, q.y - S * 0.5, S * 0.84, S);
          x.fillStyle = '#8af06a';
          x.beginPath();
          x.moveTo(ax, q.y - S * 0.3);
          x.lineTo(ax + S * 0.3, q.y + S * 0.2);
          x.lineTo(ax - S * 0.3, q.y + S * 0.2);
          x.fill();
        }
      }
      if (g.coop)
        for (const h of g.heroes.values()) {
          put(h.pos.x, h.pos.y + 2.05 + h.model.lift, h.pos.z);
          if (h !== g.me && !h.away) this.text(h.name, q.x, q.y, S * 0.8, h.alive ? '#e8f4d8' : '#ff8a7a');
          if (!h.alive && h.revive > 0) {
            x.lineWidth = 5;
            x.strokeStyle = '#0a0a0e';
            x.beginPath();
            x.arc(q.x, q.y + S * 1.6, S, 0, 7);
            x.stroke();
            x.lineWidth = 4;
            x.strokeStyle = '#8af06a';
            x.beginPath();
            x.arc(q.x, q.y + S * 1.6, S, -1.57, -1.57 + h.revive * 6.283);
            x.stroke();
          }
        }
      for (const [h, b] of this.bubbles) {
        b.t -= dt;
        if (b.t <= 0) {
          this.bubbles.delete(h);
          continue;
        }
        put(h.pos.x, h.pos.y + 2.6, h.pos.z);
        x.font = `800 ${Math.round(S * 0.85)}px ${UI_FONT}`;
        const w = x.measureText(b.txt).width + 18;
        x.fillStyle = '#f4ecd8';
        x.fillRect(q.x - w / 2, q.y - S * 0.7, w, S * 1.35);
        x.fillRect(q.x - 3, q.y + S * 0.6, 6, 6);
        x.fillStyle = '#1a1420';
        x.fillText(b.txt, q.x, q.y);
      }
      if (this.flowT > 0) {
        put(g.me.pos.x, g.me.pos.y + 2.0, g.me.pos.z);
        for (let i = 0; i < 5; i++) {
          x.fillStyle = i < this.flow ? '#ffe9a0' : '#0a0a0e90';
          x.fillRect(q.x - 26 + i * 11, q.y, 8, 4);
        }
      }
      if (g.mode === 'run') {
        this.goal(S);
        this.arrows(S);
        if (!(g.bossE && innerWidth < innerHeight)) {
          this.chart.draw(x, g, this.spot.x, this.spot.y, this.spot.r);
        }
      } else {
        this.way.draw(x, S, this.spot, (t, a, b, z, c) => this.text(t, a, b, z, c), dt);
        this.barks(S);
      }
    }
    for (const p of g.pops) {
      P.toScreen(p.p, q);
      const k = p.t < 0.08 ? 1.45 - p.t * 5.6 : 1;
      x.globalAlpha = Math.min(1, (p.life - p.t) * 5);
      this.text(p.txt, q.x, q.y, S * p.size * k, p.col);
    }
    x.globalAlpha = 1;
  }
  /** What the townspeople say as you pass. */
  private barks(S: number) {
    const x = this.x,
      q = this.tmp;
    for (const b of this.g.life?.barks ?? []) {
      // keepers have their name overhead, so the words go above it
      const named = SPOTS.some((s) => s.npc?.x === b.at.x && s.npc.z === b.at.z);
      this.g.pipe.toScreen({ x: b.at.x, y: b.at.y + (named ? 2.7 : 2.2), z: b.at.z } as never, q);
      if (named) q.y -= S * 3.4;
      else if (this.way.signsAt.some((s) => Math.abs(s.x - q.x) < S * 7 && Math.abs(s.y - q.y) < S * 2.2)) continue;
      x.globalAlpha = Math.min(1, b.t * 4, (3.4 - b.t) * 8);
      x.font = `800 ${Math.round(S * 0.8)}px ${UI_FONT}`;
      const w = x.measureText(b.txt).width + 20,
        X = Math.max(w / 2 + 6, Math.min(innerWidth - w / 2 - 6, q.x)),
        Y = q.y;
      x.fillStyle = '#1a1420';
      x.fillRect(X - w / 2 - 2, Y - S * 0.66 - 2, w + 4, S * 1.3 + 4);
      x.fillStyle = '#f4ecd8';
      x.fillRect(X - w / 2, Y - S * 0.66, w, S * 1.3);
      x.fillRect(q.x - 4, Y + S * 0.6, 8, 5);
      x.fillRect(q.x - 2, Y + S * 0.6 + 5, 4, 4);
      x.fillStyle = '#1a1420';
      x.fillText(b.txt, X, Y);
    }
    x.globalAlpha = 1;
  }
  /** What to do here, written on the thing itself: a meter over the lantern, a mark over every nest. */
  private goal(S: number) {
    const g = this.g,
      x = this.x,
      q = this.tmp,
      t = performance.now() / 1000,
      hop = Math.abs(Math.sin(t * 3.6)) * S * 0.35;
    const down = (X: number, Y: number, k: number, col: string) => {
      for (const [c, m] of [
        ['#0a0a0e', 1.4],
        [col, 1],
      ] as const) {
        x.fillStyle = c;
        x.beginPath();
        x.moveTo(X, Y + k * m * 0.8);
        x.lineTo(X - k * m * 0.75, Y - k * m * 0.5);
        x.lineTo(X + k * m * 0.75, Y - k * m * 0.5);
        x.fill();
      }
    };
    const h = g.hold;
    if (h) {
      g.pipe.toScreen({ x: h.x, y: heightAt(h.x, h.z) + 3.5, z: h.z } as never, q);
      const r = S * 1.25,
        // never up under the health bar
        Y = Math.max(S * 7, q.y - r),
        col = h.in ? '#ffd86a' : '#ff8a5a';
      x.lineCap = 'butt';
      for (const [c, w, a] of [
        ['#0a0a0ed0', S * 0.62, 1],
        ['#ffffff30', S * 0.34, 1],
        [col, S * 0.34, g.prog],
      ] as const) {
        x.strokeStyle = c;
        x.lineWidth = w;
        x.beginPath();
        x.arc(q.x, Y, r, -1.571, -1.571 + 6.283 * a);
        x.stroke();
      }
      this.text(`${Math.floor(g.prog * 100)}`, q.x, Y, S * 0.95, '#fff4d8');
      if (!h.me) {
        if (!h.in) this.text('Stand in the ring', q.x, Y - r - S * 0.95, S * (1 + 0.06 * Math.sin(t * 6)), '#ffd86a');
        // and a mark on the ground inside the ring, on the side the hero comes from
        const p = g.me.pos,
          L = Math.hypot(p.x - h.x, p.z - h.z) || 1,
          X = h.x + ((p.x - h.x) / L) * 3.2,
          Z = h.z + ((p.z - h.z) / L) * 3.2;
        g.pipe.toScreen({ x: X, y: heightAt(X, Z) + 0.7, z: Z } as never, q);
        down(q.x, q.y - hop, S * 0.8, '#ffd86a');
      }
    }
    this.extras(S, hop, down);
    if (g.nests && !g.bossE)
      for (const e of g.enemies) {
        if (e.dead || !isNest(e.kind)) continue;
        g.pipe.toScreen({ x: e.pos.x, y: e.top + 0.75, z: e.pos.z } as never, q);
        down(q.x, q.y - hop, S * 0.6, '#ff6a4a');
      }
  }
  /** Marks over whatever belongs to a surprise. */
  private extras(S: number, hop: number, down: (X: number, Y: number, k: number, col: string) => void) {
    const g = this.g,
      x = this.x,
      q = this.tmp,
      me = g.me.pos,
      over = (p: { x: number; y: number; z: number }, y: number) => g.pipe.toScreen({ x: p.x, y: p.y + y, z: p.z } as never, q);
    for (const p of g.props) {
      if (p.gone) continue;
      const near = Math.hypot(p.pos.x - me.x, p.pos.z - me.z);
      if (p.kind === 'cache' && near < 9) {
        over(p.pos, 1.3);
        this.text('?', q.x, q.y - hop * 0.6, S * 1.3, '#ffe08a');
      } else if (p.kind === 'wisp' && !p.s) {
        over(p.pos, 1.7);
        down(q.x, q.y - hop, S * 0.45, '#9fe8ff');
      } else if (p.kind === 'shrine' && g.run?.bless === undefined) {
        const b = BLESSINGS[p.s];
        over(p.pos, 2.9);
        this.text(b.name, q.x, q.y, S * 0.95, b.css);
        if (near < 7) this.text(b.text, q.x, q.y + S * 0.95, S * 0.62, '#f4ecd8');
      } else if (p.kind === 'soul') {
        over(p.pos, 2.1);
        for (const [c, w, a] of [
          ['#0a0a0ed0', S * 0.42, 1],
          ['#ff9ae0', S * 0.22, 1 - p.s],
        ] as const) {
          x.strokeStyle = c;
          x.lineWidth = w;
          x.beginPath();
          x.arc(q.x, q.y, S * 0.8, -1.571, -1.571 + 6.283 * a);
          x.stroke();
        }
        this.text(`${Math.ceil((1 - p.s) * 7)}`, q.x, q.y, S * 0.8, '#ffe0f6');
      }
    }
    for (const e of g.enemies)
      if (e.affix === 'tyv' && !e.dead) {
        over(e.pos, e.y + 2.5);
        down(q.x, q.y - hop, S * 0.7, '#ffd84a');
      }
  }
  private arrows(S: number) {
    const g = this.g,
      x = this.x,
      q = this.tmp,
      W = innerWidth,
      H = innerHeight,
      m = 34,
      cx = W / 2,
      cy = H / 2,
      mark = (px: number, pz: number, py: number, col: string) => {
        g.pipe.toScreen({ x: px, y: py, z: pz } as never, q);
        if (q.x > m && q.x < W - m && q.y > m && q.y < H - m) return;
        const a = Math.atan2(q.y - cy, q.x - cx),
          k = Math.min((W / 2 - m) / Math.abs(Math.cos(a) || 1e-3), (H / 2 - m) / Math.abs(Math.sin(a) || 1e-3));
        x.save();
        x.translate(cx + Math.cos(a) * k, cy + Math.sin(a) * k);
        x.rotate(a);
        x.fillStyle = '#0a0a0e';
        x.beginPath();
        x.moveTo(S * 0.7, 0);
        x.lineTo(-S * 0.5, S * 0.6);
        x.lineTo(-S * 0.5, -S * 0.6);
        x.fill();
        x.fillStyle = col;
        x.beginPath();
        x.moveTo(S * 0.5, 0);
        x.lineTo(-S * 0.36, S * 0.42);
        x.lineTo(-S * 0.36, -S * 0.42);
        x.fill();
        x.restore();
      };
    for (const h of g.heroes.values()) if (h !== g.me && !h.away) mark(h.pos.x, h.pos.z, h.pos.y + 1, h.alive ? '#8af06a' : '#ff5a4a');
    if (g.hold && !g.hold.me) mark(g.hold.x, g.hold.z, 2, '#ffd86a');
    if (g.bossE) mark(g.bossE.pos.x, g.bossE.pos.z, 1.5, '#ffb84a');
    else if (g.nests) {
      for (const e of g.enemies) if (isNest(e.kind)) mark(e.pos.x, e.pos.z, 0.8, '#ff5a4a');
    } else if (g.enemies.length <= 4 && g.left <= 4) for (const e of g.enemies) mark(e.pos.x, e.pos.z, 0.6, '#ff8a7a');
    for (const e of g.enemies) if (e.affix && (AFFIX[e.affix].rare || e.affix === 'tyv')) mark(e.pos.x, e.pos.z, 1, AFFIX[e.affix].col);
    // The way on can wait while there is something else to do right here
    const f = g.feats.now,
      to = f && f.k !== 'shrine' && f.k !== 'wisps' ? null : guide(g);
    if (to && !(to.far <= 0)) {
      // golden chevrons that run from the hero towards the next place
      const p = g.me.pos,
        L = Math.hypot(to.x - p.x, to.z - p.z) || 1,
        ux = (to.x - p.x) / L,
        uz = (to.z - p.z) / L,
        t = (performance.now() / 700) % 1;
      if (L > 3)
        for (let i = 0; i < 3; i++) {
          const k = 1.7 + (i + t) * 0.75,
            y = heightAt(p.x + ux * k, p.z + uz * k) + 0.06;
          const c = [
            [0.24, 0],
            [-0.12, 0.3],
            [-0.02, 0],
            [-0.12, -0.3],
          ].map(([f, w]) => {
            g.pipe.toScreen({ x: p.x + ux * (k + f) - uz * w, y, z: p.z + uz * (k + f) + ux * w } as never, q);
            return [q.x, q.y];
          });
          x.globalAlpha = Math.sin(((i + t) / 3) * Math.PI) * 0.85;
          x.fillStyle = '#ffd86a';
          x.strokeStyle = '#1a120a';
          x.lineWidth = 2;
          x.beginPath();
          c.forEach(([a, b], n) => (n ? x.lineTo(a, b) : x.moveTo(a, b)));
          x.closePath();
          x.stroke();
          x.fill();
        }
      x.globalAlpha = 1;
    }
    for (const d of g.loot.drops) if (d.it && d.it.rar >= 3 && d.land) mark(d.m.position.x, d.m.position.z, 0.6, RARITY[d.it.rar].col);
  }
}
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
