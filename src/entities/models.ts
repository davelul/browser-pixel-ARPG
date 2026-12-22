import { isvette, jotun, nest_frost, rimling, yeti } from './monsters/frost';
import { arm, dypling, krabbe, kraken, manet, nest_hav } from './monsters/sea';
import { kobra, mumie, nest_sand, orm, skarabe } from './monsters/sand';
import { drage, gnist, harpe, nest_storm, vindridder } from './monsters/storm';
import { ekko, ekte, gargoyle, hoffmagiker, hulkonge, nest_krone, skyggeridder } from './monsters/crown';
import { maw, stalker, watcher } from './monsters/abyss';
import type { Model } from './monsters/base';
import { bell, eye, mother, smith } from './monsters/bosses';
import { bat, golem, imp } from './monsters/forge';
import { bones, ghost, hound } from './monsters/grave';
import { caster, frog, sporeling } from './monsters/moor';
import { nest_avgrunn, nest_gloed, nest_grav, nest_sol, nest_sopp } from './monsters/nests';
import { mould } from '../engine/rig';
import { cutSet } from './bodies';
export type { Model, Motion } from './monsters/base';

/** Every jointed monster. The slimes are made in monsters/slime.ts. */
export const MODELS: Record<string, Model> = {
  sporeling,
  frog,
  caster,
  bones,
  ghost,
  hound,
  imp,
  golem,
  bat,
  stalker,
  watcher,
  maw,
  nest_sol,
  nest_sopp,
  nest_grav,
  nest_gloed,
  nest_avgrunn,
};
export const BOSSES: Record<string, Model> = { mother, bell, smith, eye };
// Stand-ins until the new ones are sculpted
Object.assign(MODELS, {
  rimling,
  yeti,
  isvette,
  krabbe,
  manet,
  dypling,
  skarabe,
  mumie,
  kobra,
  harpe,
  vindridder,
  gnist,
  skyggeridder,
  hoffmagiker,
  gargoyle,
  arm,
  ekko,
  ekte,
  nest_frost,
  nest_hav,
  nest_sand,
  nest_storm,
  nest_krone,
});
Object.assign(BOSSES, {
  jotun,
  kraken,
  orm,
  drage,
  hulkonge,
});
/** What some bosses call on in their riddles. */
export const HELP: Record<string, string[]> = {
  kraken: ['arm'],
  hulkonge: ['ekko', 'ekte'],
};
const JELLY = ['green', 'pink', 'blue', 'gold', 'core', 'king'];
/** Sculpt monsters, and the pieces they fall into, before they are needed. */
export function prepare(kinds: string[]) {
  for (const k of kinds.flatMap((q) => [q, ...(HELP[q] ?? [])])) {
    const m = MODELS[k] ?? BOSSES[k];
    if (m) mould(m.bones);
    else if (JELLY.includes(k)) for (const n of k === 'king' ? [4] : [1, 2]) for (const t of [0, 1, 2]) cutSet(k, t, n);
  }
}
