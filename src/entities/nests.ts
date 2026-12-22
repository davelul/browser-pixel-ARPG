import * as THREE from 'three';
import { part, PAT, roughen } from '../engine/util';
import { D, ENEMIES, type Brain } from './enemy';
import { MODELS, type Model } from './models';

/** Which nest each map breeds its monsters from. */
export const NEST: Record<string, string> = {
  sol: 'nest_sol',
  sopp: 'nest_sopp',
  grav: 'nest_grav',
  gloed: 'nest_gloed',
  avgrunn: 'nest_avgrunn',
};
export const isNest = (kind: string) => kind.startsWith('nest_');
/** The referee decides when something crawls out. The nest itself only stands there. */
function* still(): Brain {
  yield 1;
}
const mound = (col: string, glow: string): Model => ({
  bones: () => [
    [
      'body',
      null,
      0,
      0,
      0,
      [
        part(roughen(new THREE.SphereGeometry(0.8, 16, 9, 0, 6.3, 0, 1.6).scale(1, 1.3, 1), 0.5, 2.4, 3), col, {
          pat: PAT.HIDE,
          flat: true,
        }),
        ...[0, 1, 2, 3, 4].map((i) =>
          part(
            new THREE.SphereGeometry(0.17, 8, 6).translate(Math.cos(i * 1.26) * 0.62, 0.45 + (i % 2) * 0.35, Math.sin(i * 1.26) * 0.62),
            glow,
            {
              emis: 1.5,
            },
          ),
        ),
      ],
    ],
  ],
  pose: (b, m) => {
    const k = 1 + Math.sin(m.t * 2.6) * 0.03 + (m.an === 'cast' ? 0.16 * Math.exp(-m.at * 5) : 0);
    b.body.scale.set(k, 2 - k, k);
  },
});
const T = (kind: string, name: string, hp: number, goo: string, gore: 'goo' | 'bone' | 'magma' | 'void' | 'spore', col: string) => {
  ENEMIES[kind] = D(name, hp, 0, 0.001, 30, 3, 0.8, 1.4, goo, gore, still);
  MODELS[kind] ??= mound(col, goo);
};
T('nest_sol', 'Slimreir', 190, '#7fe83a', 'goo', '#3a5a2a');
T('nest_sopp', 'Sporereir', 190, '#c77bff', 'spore', '#4a3050');
T('nest_grav', 'Åpen grav', 200, '#8fb8ff', 'bone', '#3a3842');
T('nest_gloed', 'Slaggovn', 210, '#ff8a3a', 'magma', '#3a2a28');
T('nest_avgrunn', 'Øyeklase', 210, '#d05aff', 'void', '#251a35');
