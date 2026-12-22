import type { Game } from '../game/game';
import { SLOT_NAME, UNIQUE, type Item } from '../game/items';
import { itemIconSoon } from './icons';
import './reveal.css';

/** A legendary has just been picked up. Tell the player what it changes, there and then. */
export function reveal(g: Game, it: Item) {
  if (!it.uniq) return;
  document.getElementById('reveal')?.remove();
  const box = document.createElement('div'),
    pic = document.createElement('img'),
    txt = document.createElement('div'),
    line = (tag: string, s: string) => txt.appendChild(document.createElement(tag)).append(s);
  box.id = 'reveal';
  box.setAttribute('role', 'status');
  pic.alt = '';
  pic.style.visibility = 'hidden';
  line('small', `Legendary ${SLOT_NAME[it.slot].toLowerCase()}. Grows with you.`);
  line('b', it.name);
  line('p', UNIQUE[it.uniq].text);
  box.append(pic, txt);
  box.addEventListener('animationend', () => box.remove());
  document.body.append(box);
  itemIconSoon(g.pipe, it, g.save.cls)
    .then((u) => {
      pic.src = u;
      pic.style.visibility = '';
    })
    .catch(() => {});
}
