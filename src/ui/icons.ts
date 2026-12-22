/** Tiny hand-drawn icons. Palette: # outline, a main, b light, c dark, d accent. */
const I: Record<string, string[]> = {
  sword: ['..........##', '.........#b#', '........#ba#', '.......#ba#.', '......#ba#..', '.....#ba#...', '.##.#ba#....', '.#d#ba#.....', '..#dd#......', '..#dd##.....', '.#c##d#.....', '#c#..##.....', '##..........'],
  helm: ['...######...', '..#bbaaa#...', '.#bbaaaac#..', '.#baaaaac#..', '.#dddddddd#.', '.#a######c#.', '.#a#a##ac#..', '.#aaaddac#..', '..#aaddc#...', '..#cacdc#...', '...#####....'],
  chest: ['.###....###.', '#dba####acd#', '#bbaabbaacc#', '#.#aabbaa#.#', '#c#aaddaa#c#', '.##aaddaa##.', '..#aabbac#..', '..#aabbac#..', '..#dddddd#..', '..#a#ca#c#..', '..########..'],
  gloves: ['...#.##.#...', '..#b#ba#a#..', '..#b#ba#a##.', '..#bbaaaa#a#', '#.#baaaaa#a#', '##baaaaaaac#', '.#baaaaaac#.', '..#ddddddd#.', '..#aaaaac#..', '..#aaaacc#..', '..########..'],
  boots: ['..#####.....', '..#dddd#....', '..#baac#....', '..#baac#....', '..#baac#....', '..#baac###..', '..#baaaaab#.', '..#aaaaaaac#', '..#cccccccc#', '..##########'],
  amulet: ['..##....##..', '.#d.#..#.d#.', '.#d......d#.', '..#d....d#..', '...#d##d#...', '....#dd#....', '...#dabd#...', '..#dabbad#..', '..#daaacd#..', '...#dacd#...', '....####....'],
  gel: ['....####....', '..##bbaa##..', '.#bbbaaaaa#.', '.#bbaaaaaa#.', '#baa#aa#aac#', '#aaa#aa#aac#', '#aaaaaaaacc#', '#caaaaaaccc#', '.##########.'],
  core: ['....####....', '...#bbaa#...', '..#bbdaaa#..', '.#bbddaaac#.', '.#baddaaac#.', '.#aaaaaacc#.', '..#aaaacc#..', '...#aacc#...', '....####....'],
  herb: ['.....#...##.', '....#b#.#b#.', '....#b##ba#.', '.##.#ba#a#..', '#bb##ba##...', '#baa#a#.##..', '.#aa#a##ba#.', '..##ca#aa#..', '....#c##....', '....#c#.....', '....###.....'],
  coin: ['...#####....', '..#bbbaa#...', '.#baaaaac#..', '.#bab#aac#..', '.#bab#aac#..', '.#bab#aac#..', '.#baaaacc#..', '..#aaccc#...', '...#####....'],
  whirl: ['...bbbbb....', '..ba...bbb..', '.ba......bb.', '.b..bbb...b.', 'ba.ba.bb..ba', 'b..b...b..ba', 'b..bb.....b.', 'ba..bbbbbba.', '.ba.........', '.bba....b...', '..bbbbbb....'],
  slam: ['.....bb.....', '.....aa.....', '.....aa.....', '....baab....', '.....aa.....', '.....aa.....', '.d...aa...d.', '..d..aa..d..', 'd..d.bb.d..d', '.dd.dddd.dd.', 'd..dd..dd..d'],
  wave: ['..bbbb......', '....bbbb....', '......abb...', '.......abb..', '..b....aabb.', '.......aabb.', '.b.....aabb.', '.......abb..', '......abb...', '....bbbb....', '..bbbb......'],
  dash: ['............', '.b...bb.....', '..bb..bbb...', '...bb..abb..', 'aa..bb..abb.', '.....ab..ab.', 'aa..bb..abb.', '...bb..abb..', '..bb..bbb...', '.b...bb.....', '............'],
  bag: ['....####....', '...#....#...', '..########..', '.#bbaaaaac#.', '.#baaaaaac#.', '#ddddddddddd', '#baaad#aaac#', '#baaaddaaac#', '#baaaaaaacc#', '.#aaaaaacc#.', '..########..'],
  sound: ['.....b......', '....bb..b...', '...bbb...b..', 'bbbbbb.b..b.', 'bbbbbb..b.b.', 'bbbbbb..b.b.', 'bbbbbb.b..b.', '...bbb...b..', '....bb..b...', '.....b......'],
};
const PAL: Record<string, [string, string, string, string]> = {
  gel: ['#5cc92e', '#a5f56a', '#2c7a22', '#fff'], core: ['#3aa8ff', '#c5f0ff', '#1c4fa8', '#fff'], herb: ['#4fc79a', '#aef5d2', '#25745a', '#fff'], coin: ['#ffc93a', '#fff0a0', '#b8780c', '#fff'], whirl: ['#e8a93a', '#fff0b8', '#a05a10', '#fff'], slam: ['#c9d6e6', '#ffffff', '#76869c', '#ff9b3a'], wave: ['#3aa8ff', '#d0f6ff', '#1c4fa8', '#fff'], dash: ['#4f8fb8', '#bdeaff', '#fff', '#fff'], bag: ['#9a6334', '#c98d52', '#623a1c', '#e0b04a'], sound: ['#fff', '#e9dfc4', '#fff', '#fff'],
};
const cache = new Map<string, string>();
export function icon(n: string, tint?: string): string {
  const key = n + (tint ?? ''); const hit = cache.get(key); if (hit) return hit; const rows = I[n], w = Math.max(...rows.map((r) => r.length)), S = 14, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d')!; const p = PAL[n] ?? ['#93a3b8', '#e2ebf5', '#56657c', tint ?? '#d9a441']; const m: Record<string, string> = { '#': '#10141c', a: p[0], b: p[1], c: p[2], d: PAL[n] ? p[3] : (tint ?? p[3]) }; const ox = (S - w) >> 1, oy = (S - rows.length) >> 1;
  rows.forEach((r, j) => [...r].forEach((k, i) => { if (m[k]) { x.fillStyle = m[k]; x.fillRect(ox + i, oy + j, 1, 1); } })); const u = c.toDataURL(); cache.set(key, u); return u;
}
