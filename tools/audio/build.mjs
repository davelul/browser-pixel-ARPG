/**
 * Renders everything you hear in the game: `npm run audio`, or `npm run audio sol sfx` for a part of it.
 * Needs ffmpeg with libmp3lame. Writes src/assets/audio/*.mp3 and src/audio-map.json.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SR, mix, secs, stereo, wav } from './dsp.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)),
  OUT = join(ROOT, 'src/assets/audio'),
  MAP = join(ROOT, 'src/audio-map.json'),
  self = fileURLToPath(import.meta.url);
/** Loops carry a little of their own other end on both sides, so encoder padding never lands inside the loop. */
const PRE = 0.1;

const run = (cmd, args) =>
  new Promise((ok, no) => {
    let out = '';
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'inherit'] });
    p.stdout.on('data', (d) => (out += d));
    p.on('error', no);
    p.on('close', (c) => (c ? no(Error(`${cmd} ${args[0]} stopped with ${c}`)) : ok(out)));
  });
async function encode(name, st, rate) {
  const w = join(tmpdir(), `slim-${process.pid}-${name}.wav`);
  writeFileSync(w, wav(st));
  await run('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-i',
    w,
    '-c:a',
    'libmp3lame',
    '-b:a',
    rate,
    '-compression_level',
    '0',
    join(OUT, name + '.mp3'),
  ]);
  rmSync(w);
}
function wrapped(st) {
  const p = secs(PRE),
    n = st[0].length;
  return st.map((b) => {
    const o = new Float32Array(n + p * 2);
    o.set(b.subarray(n - p), 0);
    o.set(b, p);
    o.set(b.subarray(0, p), p + n);
    return o;
  });
}

async function sheets() {
  const { SFX } = await import('./sfx.mjs'),
    { EXTRA } = await import('./extra.mjs'),
    { CAST } = await import('./cast.mjs'),
    all = Object.entries({ ...SFX, ...EXTRA }),
    of = (st) => Object.fromEntries(all.filter(([, d]) => !!d[3] === st));
  return { fx: of(false), 'fx-big': of(true), ...CAST };
}
const JOBS = {
  async song(id) {
    const { SONGS } = await import('./songs.mjs'),
      S = SONGS[id](),
      out = S.render(),
      map = {};
    for (const k in out) {
      await encode(`${id}-${k}`, wrapped(out[k]), k === 'calm' ? '112k' : '96k');
      map[k] = out[k][0].length / SR;
    }
    return { songs: { [id]: { ...map, beat: S.spb / SR } } };
  },
  async amb(id) {
    const { AMBIENCE } = await import('./ambience.mjs'),
      st = AMBIENCE[id]();
    await encode(`amb-${id}`, wrapped(st), '64k');
    return { amb: { [id]: st[0].length / SR } };
  },
  /** Sheets of effects: common ones, large ones in stereo, one per hero and one per boss. Each starts with a click, which tells the game how far the decoder shifted the sound. */
  async sheet(key) {
    const { sound } = await import('./sfx.mjs'),
      defs = (await sheets())[key],
      big = key === 'fx-big',
      map = {},
      parts = [];
    let at = 0.25;
    for (const n in defs)
      map[n] = [
        key,
        ...sound(n, defs[n]).map((b) => {
          const d = b[0].length / SR,
            e = [+at.toFixed(4), +d.toFixed(4)];
          parts.push([secs(e[0]), b]);
          at += d + 0.06;
          return e;
        }),
      ];
    const sheet = big ? stereo(secs(at)) : [new Float32Array(secs(at))];
    sheet.forEach((s, c) => {
      for (let i = 0; i < 12; i++) s[secs(0.1) + i] = 0.9;
      for (const [o, b] of parts) mix(s, b[c], o);
    });
    await encode(key, sheet, big ? '128k' : '80k');
    return { sheet: key, sfx: map };
  },
};

if (process.argv[2] === '--job') {
  const [kind, id] = process.argv[3].split(':');
  console.log(JSON.stringify(await JOBS[kind](id)));
} else {
  mkdirSync(OUT, { recursive: true });
  const songs = ['frost', 'hav', 'sand', 'storm', 'krone', 'avgrunn', 'grav', 'sopp', 'gloed', 'sol', 'title', 'town'],
    want = process.argv.slice(2),
    jobs = [
      ...songs.map((s) => 'song:' + s),
      ...Object.keys(await sheets()).map((k) => 'sheet:' + k),
      ...songs.map((s) => 'amb:' + s),
    ].filter((j) => !want.length || want.some((w) => j === w || j.split(':').includes(w) || (w === 'sfx' && j.startsWith('sheet:'))));
  let map = { pre: PRE, songs: {}, amb: {}, sfx: {} };
  try {
    map = JSON.parse(readFileSync(MAP, 'utf8'));
  } catch {
    /* first build */
  }
  const work = async () => {
    for (let j; (j = jobs.shift());) {
      const t = Date.now(),
        got = JSON.parse(await run(process.execPath, [self, '--job', j]));
      if (got.sfx) {
        for (const n in map.sfx) if (map.sfx[n][0] === got.sheet || n in got.sfx) delete map.sfx[n];
        Object.assign(map.sfx, got.sfx);
      }
      Object.assign(map.songs, got.songs);
      Object.assign(map.amb, got.amb);
      console.log(j.padEnd(14), ((Date.now() - t) / 1000).toFixed(1) + ' s');
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, cpus().length) }, work));
  const sort = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
  writeFileSync(MAP, JSON.stringify({ pre: PRE, songs: sort(map.songs), amb: sort(map.amb), sfx: sort(map.sfx) }) + '\n');
}
