import { POWERS, powerText, SLOT_NAME, STAT_NAME, statOf, UNIQUE, type Item, type Stat } from '../game/items';

/** What a thing does beyond its numbers. A bargain gives a lot and takes something back. */
export function perks(it?: Item): { t: string; deal: boolean }[] {
  if (!it) return [];
  const out = it.uniq ? [{ t: UNIQUE[it.uniq].text, deal: false }] : [];
  if (it.pow) out.push({ t: powerText(it.pow), deal: !!(POWERS[it.pow.id] as { deal?: boolean }).deal });
  return out;
}
/** The same as lines of a menu. */
export const perkLines = (it: Item) =>
  perks(it)
    .map((p) => `<p class="perk ${p.deal ? 'deal' : ''}">${p.t}</p>`)
    .join('');

const unit = (k: Stat) => (STAT_NAME[k].startsWith('% ') ? '%' : ''),
  word = (k: Stat) => STAT_NAME[k].replace('% ', '');
/** The two most telling differences from what is worn, such as "+8 damage". */
export function gains(it: Item, worn?: Item): { t: string; up: boolean }[] {
  return ([...new Set([...Object.keys(it.stats), ...Object.keys(worn?.stats ?? {})])] as Stat[])
    .map((k) => ({ k, d: statOf(it, k) - (worn ? statOf(worn, k) : 0) }))
    .filter((q) => Math.abs(q.d) > 0.05)
    .slice(0, 2)
    .map(({ k, d }) => ({ t: `${d > 0 ? '+' : '−'}${Math.round(Math.abs(d) * 10) / 10}${unit(k)} ${word(k)}`, up: d > 0 }));
}
/** The offer to put on something better: what it does, and what goes away with the old one. */
export function trade(it: Item, worn?: Item) {
  const a = perks(it),
    b = perks(worn);
  return (
    (a.map((p) => `<small class="${p.deal ? 'deal' : ''}">${p.t}</small>`).join('') ||
      `<small>${gains(it, worn)
        .map((g) => g.t)
        .join(', ')}</small>`) +
    b.map((p) => `<small class="off">You give up: ${p.t}</small>`).join('') +
    `<small class="go">Wear as ${SLOT_NAME[it.slot].toLowerCase()}</small>`
  );
}
