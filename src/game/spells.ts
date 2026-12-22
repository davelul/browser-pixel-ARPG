import type { Cls } from '../entities/gear';
import { MAPS, MISSIONS } from '../world/maps';
import { ABILITIES, abilitiesOf, RANK_MAX, rankCost, ULT, ultsOf, type Element } from './data';
import type { Char, Save } from './items';
import type { St } from './events';

/**
 * How abilities grow: when each one can be learnt, the two forms it can take, and the formulas that come from casting two
 * elements after one another. The moves themselves are in combat/actions.ts, combat/spells.ts and combat/fuse.ts.
 */
export interface Form {
  name: string;
  text: string;
  /** Damage, cooldown and size, multiplied. */
  mul?: number;
  cd?: number;
  size?: number;
  /** Knockback and balance damage, multiplied. */
  kb?: number;
  st?: St;
  /** Part of the hero's life given back for each enemy hit, and shield for each cast. */
  leech?: number;
  shield?: number;
  /** Uses that can be saved up. */
  charges?: number;
  /** Leaves this on the ground where the ability lands. */
  zone?: 'fire' | 'ice';
  /** Seconds of quicker blows after the cast. */
  haste?: number;
}
export const FORM_RANK = 3;
const F = (name: string, text: string, o: Omit<Form, 'name' | 'text'>): Form => ({ name, text, ...o });
const two = (n = 'Dobbel') => F(n, 'Du kan spare opp to bruk, men hvert treffer 20 % svakere', { charges: 2, mul: 0.8 }),
  big = (n: string) => F(n, '30 % større', { size: 1.3 }),
  hard = (n: string) => F(n, '45 % mer skade, men 20 % lengre nedkjøling', { mul: 1.45, cd: 1.2 }),
  fast = (n: string) => F(n, '35 % kortere nedkjøling', { cd: 0.65 }),
  life = (n: string) => F(n, 'Hver fiende den treffer, gir deg 1 % liv', { leech: 0.01 }),
  ward = (n: string) => F(n, 'Gir deg et skjold på 15 % av livet', { shield: 0.15 }),
  burn = (n: string) => F(n, 'Etterlater ild på bakken i fire sekunder', { zone: 'fire' }),
  rime = (n: string) => F(n, 'Etterlater frost på bakken i fire sekunder', { zone: 'ice' }),
  haste = (n: string) => F(n, 'Du slår raskere i tre sekunder etterpå', { haste: 3 }),
  fell = (n: string) => F(n, 'Slår fiender dobbelt så lett ut av balanse', { kb: 1.3, st: { sunder: 4 } }),
  chill = (n: string) => F(n, 'Kjøler ned alt den treffer', { st: { chill: 0.4 } }),
  shock = (n: string) => F(n, 'Lader opp alt den treffer', { st: { shock: 4 } }),
  flame = (n: string) => F(n, 'Setter fyr på alt den treffer', { st: { burn: 3 } }),
  bleed = (n: string) => F(n, 'Alt den treffer, blør i fire sekunder', { st: { bleed: 4 } });
export const FORMS: Record<string, [Form, Form]> = {
  whirl: [life('Blodvirvel'), big('Orkanvirvel')],
  slam: [shock('Tordenfall'), two('Kjempesprang')],
  wave: [chill('Vintermåne'), fast('Nymåne')],
  charge: [two('Dobbelt løp'), ward('Skjoldmur')],
  runeblade: [haste('Hissig rune'), fast('Evig glød')],
  shout: [haste('Hærrop'), fast('Kort kommando')],
  haul: [shock('Lynlenker'), bleed('Mothaker')],
  spirit: [two('Tvillingvåpen'), flame('Brennende ånd')],
  thunder: [hard('Tors vrede'), fell('Jordskjelv')],
  parry: [ward('Festning'), fast('Rask hånd')],
  icebreaker: [hard('Bre'), two('Isbror')],
  flamewheel: [big('Solhjul'), life('Varmt blod')],
  shadowstep: [bleed('Natteknivene'), fast('Uro')],
  cyclone: [big('Storkast'), chill('Snøstorm')],
  banner: [fast('Lett fane'), ward('Kongefane')],
  swordrain: [flame('Glødende sverd'), hard('Tunge sverd')],
  bloodrite: [ward('Blodskjold'), fast('Tørst')],
  fissure: [fell('Avgrunnsslag'), rime('Isrevne')],
  sunshield: [life('Morgensol'), hard('Middagssol')],
  fireball: [two('Tvillingflamme'), burn('Oljeild')],
  nova: [ward('Vinterkåpe'), big('Stor nova')],
  arc: [fast('Rask gnist'), hard('Høyspent')],
  meteor: [big('Fjellet'), two('Meteorpar')],
  blizzard: [shock('Vintertorden'), fast('Snøbyge')],
  beam: [life('Tørst stråle'), flame('Solstråle')],
  bubble: [ward('Trygg boble'), chill('Frossen tid')],
  volley: [bleed('Mothakespyd'), two('To salver')],
  hole: [flame('Glødende rand'), hard('Kollaps')],
  firewall: [big('Lang mur'), life('Ildsluk')],
  balllight: [two('Tvillingkuler'), hard('Tung ladning')],
  comet: [big('Lavine'), rime('Brespor')],
  siphon: [flame('Feber'), ward('Lånt liv')],
  totem: [shock('Lynstein'), two('To steiner')],
  rimeguard: [fast('Tynn is'), hard('Piggrustning')],
  starswarm: [flame('Stjerneild'), haste('Stjernevind')],
  breath: [burn('Dragebål'), life('Drageblod')],
  tempest: [chill('Haglsky'), hard('Uvær')],
  rewind: [haste('Fremtidsglimt'), fast('Kort spor')],
  fan: [bleed('Taggete kniver'), two('To håndfuller')],
  pounce: [two('Fra tak til tak'), haste('Rovdyr')],
  smoke: [fast('Tynn røyk'), ward('Tykk røyk')],
  venom: [big('Stor flaske'), hard('Ren gift')],
  hook: [bleed('Kjøttkrok'), fast('Rapp hånd')],
  rimeknives: [two('To never'), hard('Istapper')],
  caltrops: [flame('Glødende pigger'), big('Hele posen')],
  firebombs: [burn('Tjærebomber'), hard('Krutt')],
  stormstep: [life('Lynets smak'), fast('Rastløs')],
  double: [fell('Tung skygge'), two('To skygger')],
  deathmark: [fast('Lang liste'), hard('Dom')],
  chakram: [big('Møllehjul'), chill('Rimhjul')],
  tripwire: [fell('Høyspent snor'), two('To snorer')],
  phantoms: [flame('Brennende ånder'), haste('Åndedans')],
  emberblades: [life('Varme hender'), fast('Evig glo')],
  skewer: [shock('Lynspiss'), hard('Ballista')],
  multishot: [flame('Ildvifte'), two('To kogger')],
  snare: [two('To sakser'), bleed('Rustne tenner')],
  firearrow: [big('Tønne med bek'), two('Tvillingbrann')],
  frostarrow: [ward('Isskjold'), big('Vinterpil')],
  arrowrain: [chill('Haglbyge'), hard('Tunge odder')],
  hopshot: [two('Dobbelt sprett'), haste('Medvind')],
  thunderarrow: [hard('Tordenkile'), fast('Gnistpil')],
  falcon: [bleed('Skarpe klør'), haste('Falkens fart')],
  bramble: [life('Levende røtter'), big('Hele lunden')],
  huntmark: [fast('Ivrig jeger'), ward('Jegerens ro')],
  ricochet: [shock('Ladd spiss'), hard('Blylodd')],
  frostmine: [two('To miner'), rime('Dyp tele')],
  stormbow: [fast('Uværsnatt'), ward('Stormens skjold')],
  arrowstorm: [life('Varm streng'), burn('Bekpiler')],
};
const NONE: Form[] = [];
/** The forms at work for a set of bits: 1 is the first, 2 the second. */
export const formsIn = (id: string, bits: number): Form[] => {
  const f = FORMS[id];
  return !bits || !f ? NONE : f.filter((_, i) => bits & (1 << i));
};
export const formOf = (c: Char, id: string) => {
  const r = c.ranks[id] ?? 0;
  return r >= RANK_MAX ? 3 : r >= FORM_RANK ? (c.forms[id] ?? 0) : 0;
};
export function pickForm(c: Char, id: string, n: 1 | 2) {
  if ((c.ranks[id] ?? 0) < FORM_RANK || !FORMS[id]) return false;
  c.forms[id] = n;
  return true;
}
export const chargesOf = (id: string, bits: number) => formsIn(id, bits).reduce((n, f) => Math.max(n, f.charges ?? 1), 1);
export const formCd = (id: string, bits: number) => formsIn(id, bits).reduce((k, f) => k * (f.cd ?? 1), 1);

// ------------------------------------------------------------------ learning
/** Why an ability cannot be learnt yet, or nothing. */
export function spellLock(s: Save, id: string): string {
  const a = ABILITIES[id];
  if (a.boss !== undefined) {
    if (s.unlocked > a.boss) return '';
    const m = MISSIONS[a.boss];
    return m ? `Læres når du slår ${MAPS[m].bossName}` : 'Læres av en boss lenger fremme';
  }
  return s.chars[a.cls].lvl < a.lvl ? `Fra nivå ${a.lvl}` : '';
}
export const canLearn = (s: Save, id: string) => {
  const r = s.chars[ABILITIES[id].cls].ranks[id] ?? 0;
  return !spellLock(s, id) && r < RANK_MAX && s.gold >= rankCost(ABILITIES[id], r);
};
export function learn(s: Save, id: string): boolean {
  const a = ABILITIES[id],
    c = s.chars[a.cls],
    r = c.ranks[id] ?? 0;
  if (a.ult || !canLearn(s, id)) return false;
  s.gold -= rankCost(a, r);
  c.ranks[id] = r + 1;
  const e = c.slots.indexOf('');
  if (!r && e >= 0) c.slots[e] = id;
  return true;
}
export function setSlot(c: Char, id: string, i: number) {
  const w = c.slots.indexOf(id);
  if (w >= 0) c.slots[w] = c.slots[i];
  c.slots[i] = id;
}
export const ultOf = (c: Char, cls: Cls) => (c.ult && ABILITIES[c.ult]?.cls === cls ? c.ult : ULT[cls]);
export function pickUlt(s: Save, id: string) {
  const a = ABILITIES[id];
  if (a.cd > 0 || spellLock(s, id)) return false;
  s.chars[a.cls].ult = id;
  return true;
}
export const isUlt = (id: string) => ABILITIES[id]?.cd === 0;
/** What the boss of a mission teaches a class. */
export const taughtBy = (cls: Cls, mission: number) => [...abilitiesOf(cls), ...ultsOf(cls)].filter((a) => a.boss === mission);
/** What a hero can learn at exactly this level. */
export const newAt = (cls: Cls, lvl: number) => abilitiesOf(cls).filter((a) => a.boss === undefined && a.lvl === lvl && lvl > 1);

// ------------------------------------------------------------------ formulas
export interface Fuse {
  name: string;
  a: Element;
  b: Element;
  text: string;
  col: string;
  mul: number;
}
const U = (a: Element, b: Element, name: string, mul: number, col: string, text: string): Fuse => ({ name, a, b, text, col, mul });
export const FUSE = {
  steam: U('fire', 'ice', 'Skoldedamp', 0.55, '#ffd8c8', 'En sky av kokende damp skader og sinker alt inni.'),
  plasma: U('fire', 'arc', 'Plasma', 1.1, '#ffb0ff', 'Fem eksplosjoner hopper fra fiende til fiende.'),
  volcano: U('fire', 'phys', 'Vulkan', 1.5, '#ff8a3a', 'Bakken sprekker, og glødende stein kaster fiendene i været.'),
  phoenix: U('fire', 'arcane', 'Føniks', 1.5, '#ffb84a', 'En fugl av ild slår ut fra deg og gir deg litt liv.'),
  conduct: U('ice', 'arc', 'Superleder', 1.0, '#9ad8ff', 'Lynet går gjennom alle på én gang og lammer dem.'),
  glacier: U('ice', 'phys', 'Isbre', 1.7, '#c8f4ff', 'Tårn av is bryter opp og fryser alt rundt.'),
  stasis: U('ice', 'arcane', 'Stillstand', 0.5, '#b8b0ff', 'Tiden stanser nesten helt i en boble.'),
  hammer: U('arc', 'phys', 'Tordenhammer', 2.6, '#b8c8ff', 'Ett enormt lyn slår ned og kaster alt utover.'),
  singular: U('arc', 'arcane', 'Singularitet', 1.6, '#d09aff', 'Alt dras sammen i ett punkt og sprenges.'),
  wraiths: U('phys', 'arcane', 'Åndehær', 0.6, '#e8d8ff', 'Åtte skygger hogger på kryss og tvers.'),
} as const satisfies Record<string, Fuse>;
export type FuseId = keyof typeof FUSE;
export const fuseOf = (a: Element, b: Element) =>
  (Object.keys(FUSE) as FuseId[]).find((k) => (FUSE[k].a === a && FUSE[k].b === b) || (FUSE[k].a === b && FUSE[k].b === a));
/** Seconds between the two casts, and rest between two formulas. */
export const FUSE_WINDOW = 3.5,
  FUSE_REST = 5;
/** Uses needed for each level of a formula. */
export const FUSE_LEVELS = [1, 20, 60, 150];
export const fuseLevel = (n = 0) => FUSE_LEVELS.filter((v) => n >= v).length;
export const fuseMul = (n = 0) => 1 + Math.max(0, fuseLevel(n) - 1) * 0.25;
export const EL_NAME: Record<Element, string> = { phys: 'Stål', fire: 'Ild', ice: 'Is', arc: 'Lyn', arcane: 'Måne' };
/** Every formula found makes all abilities 2 % stronger. */
export const bookPower = (c: Char) => Object.keys(c.book ?? {}).length * 2;
