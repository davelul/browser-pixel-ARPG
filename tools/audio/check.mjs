/** Is every sound the game asks for rendered, and is every rendered sound asked for? Run by `npm run audio:check`. */
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../../src/', import.meta.url),
  have = new Set(Object.keys(JSON.parse(readFileSync(new URL('audio-map.json', root), 'utf8')).sfx)),
  used = new Set(),
  bad = [];
let text = '';
for (const f of readdirSync(root, { recursive: true })) {
  if (!f.endsWith('.ts')) continue;
  const src = readFileSync(new URL(f, root), 'utf8');
  text += src;
  for (const m of src.matchAll(/(?:snd\.play|\.sound)\(([^,)]*)/g))
    for (const [, n] of m[1].replace(/\[[^\]]*\]/g, '').matchAll(/'([\w]+)'/g)) {
      const at = `${f}:${src.slice(0, m.index).split('\n').length}`,
        ok = n.startsWith('b_')
          ? [...have].some((h) => h.endsWith(n.slice(1)) && !h.startsWith('b_')) || have.has(n.slice(2))
          : have.has(n);
      if (ok) used.add(n);
      else if (n !== 'step' && !new RegExp(`[!=]== '${n}'`).test(m[1])) bad.push(`${at} ${n}`);
    }
}
const named = (n) => used.has(n) || text.includes(`'${n}'`) || (n.includes('_') && used.has('b' + n.slice(n.indexOf('_')))),
  idle = [...have].filter((n) => !named(n));
console.log(`${have.size} sounds.`);
if (idle.length) console.log('Not used yet:', idle.join(' '));
if (bad.length) {
  console.log('Missing:\n' + bad.join('\n'));
  process.exitCode = 1;
}
