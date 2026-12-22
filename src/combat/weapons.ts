import type { Hero } from '../game/hero';

export type WKind = 'sword' | 'axe' | 'hammer' | 'staff' | 'scythe';
export interface Weapon {
  name: string;
  /** The chain of plain attacks. A list inside the list is a coin toss. */
  chain: (string | string[])[];
  sp: number;
  mul: number;
  reach: number;
  kb: number;
  /** How hard it is on the enemy's balance. */
  poise: number;
  stop: number;
  shake: number;
  pitch: number;
}
/** What it feels like to hold each kind of weapon. Damage per second is about the same for all of them. */
export const WEAPONS: Record<WKind, Weapon> = {
  sword: {
    name: 'Sverd',
    chain: ['slashR', 'slashL', ['chop', 'thrust', 'slashR'], 'spin'],
    sp: 1,
    mul: 1,
    reach: 1,
    kb: 1,
    poise: 1,
    stop: 1,
    shake: 1,
    pitch: 1,
  },
  axe: {
    name: 'Øks',
    chain: ['hewR', 'hewL', 'chop', 'spin'],
    sp: 0.94,
    mul: 1.2,
    reach: 1.04,
    kb: 1.15,
    poise: 1.4,
    stop: 1.25,
    shake: 1.3,
    pitch: 0.88,
  },
  hammer: {
    name: 'Hammer',
    chain: ['hewR', 'hewL', 'pound'],
    sp: 0.88,
    mul: 1.32,
    reach: 1.06,
    kb: 1.6,
    poise: 2.1,
    stop: 1.6,
    shake: 1.8,
    pitch: 0.72,
  },
  staff: { name: 'Stav', chain: ['bolt1', 'bolt2', 'shove'], sp: 1, mul: 1, reach: 1, kb: 1, poise: 1, stop: 1, shake: 1, pitch: 1 },
  scythe: {
    name: 'Ljå',
    chain: ['reapR', 'reapL', 'harvest'],
    sp: 1.04,
    mul: 1,
    reach: 1.08,
    kb: 0.9,
    poise: 1.1,
    stop: 1.1,
    shake: 1.1,
    pitch: 1.12,
  },
};
export const wkind = (h: Hero): WKind => {
  const k = (h.gear.sword as { k?: string } | undefined)?.k;
  return k && k in WEAPONS ? (k as WKind) : h.cls === 'mage' ? 'staff' : 'sword';
};
export const weapon = (h: Hero) => WEAPONS[wkind(h)];
export const melee = (h: Hero) => wkind(h) !== 'staff';
/** Seconds of holding before a heavy attack reaches each step. */
export const CHARGE = [0.36, 0.82];
