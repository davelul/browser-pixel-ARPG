import { D, ENEMIES, type Brain } from './enemy';

/** Which nest each map breeds its monsters from. */
export const NEST: Record<string, string> = {
  sol: 'nest_sol',
  sopp: 'nest_sopp',
  grav: 'nest_grav',
  gloed: 'nest_gloed',
  avgrunn: 'nest_avgrunn',
  frost: 'nest_frost',
  hav: 'nest_hav',
  sand: 'nest_sand',
  storm: 'nest_storm',
  krone: 'nest_krone',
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
T('nest_sol', 'Slime Nest', 190, '#7fe83a', 'goo');
T('nest_sopp', 'Spore Nest', 190, '#c77bff', 'spore');
T('nest_grav', 'Open Grave', 200, '#8fb8ff', 'bone');
T('nest_gloed', 'Slag Furnace', 210, '#ff8a3a', 'magma');
T('nest_avgrunn', 'Eye Cluster', 210, '#d05aff', 'void');
T('nest_frost', 'Ice Nest', 220, '#8fdcff', 'void');
T('nest_hav', 'Egg Cluster', 220, '#3fe0c8', 'goo');
T('nest_sand', 'Scarab Mound', 230, '#e0b050', 'bone');
T('nest_storm', 'Charged Nest', 230, '#7fb4ff', 'void');
T('nest_krone', 'Black Altar', 240, '#ff5a4a', 'bone');
