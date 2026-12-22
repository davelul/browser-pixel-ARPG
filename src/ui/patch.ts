/** What tells one element from its neighbours: the thing it does, or its id. */
const key = (n: Node) => (n instanceof HTMLElement ? (n.dataset.do ?? n.id) : '');

/**
 * Change what stands in `a` into what stands in `b`, and touch only what differs. Elements that stay
 * keep their scroll, focus and running animations, so a menu can be drawn again without blinking.
 */
export function patch(a: Element, b: Element) {
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  // Typing changes the value and not the attribute. Leave the field that is being typed in alone.
  if (a instanceof HTMLInputElement && b instanceof HTMLInputElement && a !== document.activeElement && a.value !== b.value)
    a.value = b.value;

  const next = [...b.childNodes],
    keys = new Set(next.map(key));
  let cur = a.firstChild;
  for (const n of next) {
    // Things that are gone leave first, so the rest of the list stays the same elements
    while (cur && !keys.has(key(cur))) {
      const gone: ChildNode = cur;
      cur = cur.nextSibling;
      gone.remove();
    }
    if (cur && cur.nodeName === n.nodeName && key(cur) === key(n)) {
      if (n instanceof Element) patch(cur as Element, n);
      else if (cur.nodeValue !== n.nodeValue) cur.nodeValue = n.nodeValue;
      cur = cur.nextSibling;
    } else a.insertBefore(n, cur);
  }
  while (cur) {
    const gone: ChildNode = cur;
    cur = cur.nextSibling;
    gone.remove();
  }
}
