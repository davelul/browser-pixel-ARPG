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
  // The name is written letter by letter, one word at a time so that it can still wrap
  const name = txt.appendChild(document.createElement('b'));
  let i = 0;
  name.setAttribute('aria-label', it.name);
  for (const w of it.name.split(' ')) {
    const word = document.createElement('span');
    for (const ch of w) {
      const l = word.appendChild(document.createElement('i'));
      l.textContent = ch;
      l.style.animationDelay = `${0.35 + i++ * 0.035}s`;
    }
    name.append(word, ' ');
  }
  line('p', UNIQUE[it.uniq].text);
  // Rays turn slowly behind the picture
  const art = document.createElement('div');
  art.className = 'art';
  art.append(document.createElement('i'), pic);
  box.append(art, txt);
  box.addEventListener('animationend', (e) => e.target === box && box.remove());
  document.body.append(box);
  itemIconSoon(g.pipe, it, g.save.cls)
    .then((u) => {
      pic.src = u;
      pic.style.visibility = '';
    })
    .catch(() => {});
}
