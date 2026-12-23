import type { Game } from '../game/game';
import { DEEDS, GIFT_ICON, GIFT_NAME, Guide, newDoors, opens, PAY, type Opened } from '../game/steps';
import { ultOf } from '../game/spells';
import { img } from './icons';
import { keyName } from './input';
import './steps.css';

/** The first deeds under the health bar, and a small card low on the screen when something new opens. */
export class StepsHud {
  private line = document.createElement('div');
  private card = document.createElement('div');
  private guide = new Guide();
  private html = '';
  /** Seconds the finished deed stays before the next one takes its place. */
  private hold = 0;
  private queue: Opened[] = [];
  private wait = 0;
  private left = 0;
  constructor(
    private g: Game,
    private keys: () => void,
  ) {
    this.line.id = 'deed';
    this.card.id = 'opened';
    document.querySelector('.bars')!.append(this.line);
    document.querySelector('#hud')!.append(this.card);
  }
  /** What to press, as a key on a keyboard or gamepad and as the picture on the button on a phone. */
  private key = (a: string) => {
    const g = this.g,
      m = g.input.mode;
    if (m === 'touch') {
      if (a === 'heavy') return '';
      return img(a === 'ult' ? ultOf(g.char, g.save.cls) : a === 'dash' ? 'dash' : g.char.slots[+a[1]] || 'attack');
    }
    const n = m === 'pad' ? { dash: 'A', heavy: 'LT', a0: 'RB', a1: 'B', a2: 'Y', ult: 'RT' }[a] : keyName(g.input.code(a));
    return n ? `<kbd>${n}</kbd>` : '';
  };
  private show(l: Opened[], wait: number) {
    if (!l.length) return;
    if (!this.queue.length && this.left <= 0) this.wait = wait;
    this.queue.push(...l);
  }
  event(e: string, d: unknown) {
    const g = this.g;
    if (e === 'level') {
      const { from, to } = typeof d === 'number' ? { from: d - 1, to: d } : (d as { from: number; to: number });
      this.keys();
      // the level itself has the screen first
      this.show(opens(g.save, g.save.cls, from, to), 0.9);
    } else if (e === 'opened') this.keys();
    else if (e === 'map') {
      this.queue = [];
      this.left = 0;
      this.card.classList.remove('on');
      if (g.mode === 'town') this.show(newDoors(g.save), 4);
    } else if (e === 'deed') {
      const q = d as { id: string; pay: number; n: number; of: number },
        w = DEEDS.find((o) => o.id === q.id)!;
      if (g.mode === 'run') {
        this.put(
          `<b class="ok">${img('check')}${w.text(() => '')}</b><small>+${q.pay} gold${q.n <= q.of ? `, ${q.n} of ${q.of}` : ''}</small>`,
        );
        this.line.classList.add('done');
        this.hold = 2.2;
      }
      if (q.n === q.of) this.show([{ icon: GIFT_ICON[w.set], name: 'Well done', text: `Your reward is ${GIFT_NAME[w.set]}` }], 1);
    }
  }
  private put(h: string) {
    if (h === this.html) return;
    this.line.innerHTML = this.html = h;
    this.line.classList.toggle('on', !!h);
  }
  update(dt: number) {
    const g = this.g,
      quiet = g.cine.on || document.body.classList.contains('menu');
    if ((this.hold -= dt) < 0) {
      this.line.classList.remove('done');
      const q = g.bossE || g.won ? null : this.guide.next(g, dt);
      this.put(
        q
          ? `<b>${q.d.text(this.key)}</b><small>${q.d.n > 1 ? `${q.has} of ${q.d.n}` : q.late ? `+${PAY[q.d.set]} gold` : `Deed ${Math.min(q.n + 1, q.of)} of ${q.of}`}</small>`
          : '',
      );
    }
    if (quiet) return;
    if (this.left > 0) {
      if ((this.left -= dt) <= 0) {
        this.card.classList.remove('on');
        this.wait = 0.35;
      }
    } else if (this.queue.length && (this.wait -= dt) <= 0) {
      const o = this.queue.shift()!;
      this.card.innerHTML = `${img(o.icon)}<span><b>${o.name}</b><small>${o.text}${o.act && g.input.mode !== 'touch' ? ` ${this.key(o.act)}` : ''}</small></span>`;
      this.card.classList.add('on');
      this.left = this.queue.length > 2 ? 2.4 : 3.4;
      g.snd.play('talent', 0.6, 1.1);
      if (o.act) {
        const b = document.querySelector(`#acts [data-act=${o.act}]`)!;
        b.classList.remove('woke');
        void (b as HTMLElement).offsetWidth;
        b.classList.add('woke');
      }
    }
  }
}
