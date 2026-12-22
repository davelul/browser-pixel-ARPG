import { KINDS, type WeaponKind } from '../entities/gear';
import type { Hero } from '../game/hero';

export type WKind = WeaponKind;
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
    name: 'Sword',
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
    name: 'Axe',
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
  staff: { name: 'Staff', chain: ['bolt1', 'bolt2', 'shove'], sp: 1, mul: 1, reach: 1, kb: 1, poise: 1, stop: 1, shake: 1, pitch: 1 },
  scythe: {
    name: 'Scythe',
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
  dagger: {
    name: 'Daggers',
    chain: ['cutR', 'cutL', ['stabR', 'stabL'], 'crosscut'],
    sp: 1.12,
    mul: 0.67,
    reach: 0.86,
    kb: 0.6,
    poise: 0.65,
    stop: 0.7,
    shake: 0.7,
    pitch: 1.4,
  },
  claw: {
    name: 'Claws',
    chain: ['cutR', 'cutL', 'crosscut', 'twirl'],
    sp: 1.16,
    mul: 0.65,
    reach: 0.84,
    kb: 0.7,
    poise: 0.8,
    stop: 0.8,
    shake: 0.9,
    pitch: 1.25,
  },
  bow: { name: 'Bow', chain: ['draw1', 'draw2', 'draw3'], sp: 1, mul: 1, reach: 1, kb: 1, poise: 1, stop: 1, shake: 1, pitch: 1 },
  crossbow: {
    name: 'Crossbow',
    chain: ['snap1', 'snap1', 'snap2'],
    sp: 0.9,
    mul: 1.22,
    reach: 0.9,
    kb: 1.7,
    poise: 1.7,
    stop: 1.3,
    shake: 1.5,
    pitch: 0.85,
  },
};
export const wkind = (h: Hero): WKind => {
  const k = (h.gear.sword as { k?: string } | undefined)?.k;
  return k && k in WEAPONS ? (k as WKind) : KINDS[h.cls][0];
};
export const weapon = (h: Hero) => WEAPONS[wkind(h)];
const FAR: WKind[] = ['staff', 'bow', 'crossbow'];
export const melee = (h: Hero) => !FAR.includes(wkind(h));
/** Seconds of holding before a heavy attack reaches each step. */
export const CHARGE = [0.36, 0.82];
