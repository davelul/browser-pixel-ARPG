import { D, ENEMIES, type Brain } from './enemy';

/** Which nest each map breeds its monsters from. */
export const NEST: Record<string, string> = {
  sol: 'nest_sol',
  sopp: 'nest_sopp',
  grav: 'nest_grav',
  gloed: 'nest_gloed',
  avgrunn: 'nest_avgrunn',
  frost: 'nest_grav',
  hav: 'nest_sopp',
  sand: 'nest_grav',
  storm: 'nest_avgrunn',
  krone: 'nest_avgrunn',
};
export const isNest = (kind: string) => kind.startsWith('nest_');
/** Things that stand where they stand: no blow moves them. */
export const rooted = (kind: string) => isNest(kind) || kind === 'arm' || kind === 'ekko' || kind === 'ekte';
/** The referee decides when something crawls out. The nest itself only stands there. */
function* still(): Brain {
  yield 1;
}
const T = (kind: string, name: string, hp: number, goo: string, gore: 'goo' | 'bone' | 'magma' | 'void' | 'spore') => {
  ENEMIES[kind] = D(name, hp, 0, 0.001, 30, 3, 0.8, 1.4, goo, gore, still);
};
T('nest_sol', 'Slimreir', 190, '#7fe83a', 'goo');
T('nest_sopp', 'Sporereir', 190, '#c77bff', 'spore');
T('nest_grav', 'Åpen grav', 200, '#8fb8ff', 'bone');
T('nest_gloed', 'Slaggovn', 210, '#ff8a3a', 'magma');
T('nest_avgrunn', 'Øyeklase', 210, '#d05aff', 'void');
