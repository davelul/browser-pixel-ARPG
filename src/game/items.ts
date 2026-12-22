import { pick, rnd } from '../engine/util';

export const SLOTS = ['sword', 'helm', 'chest', 'gloves', 'boots', 'amulet'] as const;
export type Slot = (typeof SLOTS)[number];
export const SLOT_NAME: Record<Slot, string> = { sword: 'Sverd', helm: 'Hjelm', chest: 'Brynje', gloves: 'Hansker', boots: 'Støvler', amulet: 'Amulett' };
export const RARITY = [
  { name: 'Vanlig', col: '#c9d0d4', w: 52 }, { name: 'Magisk', col: '#5aa2ff', w: 30 }, { name: 'Sjelden', col: '#ffd84a', w: 13 }, { name: 'Episk', col: '#c66bff', w: 4.2 }, { name: 'Legendarisk', col: '#ff8a2a', w: 1.1 },
] as const;
export type Stat = 'dmg' | 'hp' | 'armor' | 'crit' | 'critDmg' | 'speed' | 'move' | 'leech' | 'gold' | 'power';
export const STAT_NAME: Record<Stat, string> = { dmg: 'Skade', hp: 'Liv', armor: 'Rustning', crit: '% kritisk sjanse', critDmg: '% kritisk skade', speed: '% angrepsfart', move: '% løpefart', leech: 'Liv per treff', gold: '% mer gull', power: '% evneskade' };
export type Unique = 'fire' | 'storm' | 'moon';
export const UNIQUE: Record<Unique, { name: string; text: string }> = {
  fire: { name: 'Morgenbrann', text: 'Slimer du dreper eksploderer i flammer.' }, storm: { name: 'Tordentann', text: 'Treff har 25 % sjanse for kjedelyn.' }, moon: { name: 'Månefall', text: 'Siste slag i komboen kaster en månebue.' },
};
export interface Item { id: number; slot: Slot; name: string; rar: number; lvl: number; up: number; stats: Partial<Record<Stat, number>>; uniq?: Unique }
export type Mat = 'gel' | 'core' | 'herb';
export const MAT_NAME: Record<Mat, string> = { gel: 'Slimgelé', core: 'Slimkjerne', herb: 'Månegress' };

const BASE: Record<Slot, { names: string[]; main: Stat; v: number }> = {
  sword: { names: ['Kortsverd', 'Langsverd', 'Riddersverd', 'Bredsverd', 'Runeklinge'], main: 'dmg', v: 5 }, helm: { names: ['Lærhette', 'Jernhjelm', 'Visirhjelm', 'Kronhjelm'], main: 'armor', v: 3 }, chest: { names: ['Ringbrynje', 'Platebrynje', 'Skogsharnisk'], main: 'armor', v: 5 },
  gloves: { names: ['Lærhansker', 'Stålhansker', 'Klohansker'], main: 'armor', v: 2 }, boots: { names: ['Støvler', 'Jernstøvler', 'Vandrerstøvler'], main: 'armor', v: 2 }, amulet: { names: ['Amulett', 'Talisman', 'Runestein'], main: 'hp', v: 12 },
};
const AFF: [Stat, number, string][] = [['dmg', 2.2, 'Styrkens'], ['hp', 9, 'Bjørnens'], ['armor', 2, 'Eikens'], ['crit', 3, 'Falkens'], ['critDmg', 10, 'Ulvens'], ['speed', 4, 'Vindens'], ['move', 3, 'Hjortens'], ['leech', 0.7, 'Iglens'], ['gold', 10, 'Skjærens'], ['power', 7, 'Månens']];
const FLAT: Stat[] = ['dmg', 'hp', 'armor'];
let uid = Date.now() % 1e9;

export function rollItem(lvl: number, luck: number, minRar = 0): Item {
  const w = RARITY.map((r, i) => (i < minRar ? 0 : r.w * (i ? 1 + luck * i * 0.6 : 1))); let x = rnd(w.reduce((a, b) => a + b, 0)), rar = 0; while (x > w[rar] && rar < 4) x -= w[rar++];
  const slot: Slot = rar === 4 ? 'sword' : pick(SLOTS), b = BASE[slot], g = 1 + (lvl - 1) * 0.16; const stats: Item['stats'] = { [b.main]: Math.round(b.v * g * rnd(0.9, 1.25) * (1 + rar * 0.22)) };
  const pool = [...AFF].sort(() => Math.random() - 0.5).slice(0, rar === 0 ? 0 : rar === 4 ? 4 : rar + 0); for (const [s, v] of pool) stats[s] = Math.round(((stats[s] ?? 0) + v * (FLAT.includes(s) || s === 'leech' ? g : 1 + lvl * 0.03) * rnd(0.7, 1.3)) * 10) / 10;
  const base = b.names[Math.min(b.names.length - 1, Math.floor(rnd(b.names.length)))]; const it: Item = { id: uid++, slot, name: base, rar, lvl, up: 0, stats };
  if (rar === 4) { it.uniq = pick(['fire', 'storm', 'moon'] as const); it.name = UNIQUE[it.uniq].name; } else if (pool.length) it.name = `${pool[0][2]} ${base.toLowerCase()}`; return it;
}
export const statOf = (it: Item, s: Stat) => (it.stats[s] ?? 0) * (1 + it.up * 0.12);
export const score = (it: Item) => { const k: Record<Stat, number> = { dmg: 3, hp: 0.5, armor: 1.6, crit: 1.6, critDmg: 0.4, speed: 1.3, move: 1, leech: 5, gold: 0.15, power: 0.6 }; let s = it.uniq ? 25 : 0; for (const q in it.stats) s += statOf(it, q as Stat) * k[q as Stat]; return s; };
export const upCost = (it: Item) => ({ gold: Math.round((25 + it.lvl * 8) * (1 + it.up * 0.8) * (1 + it.rar * 0.5)), gel: 2 + it.up * 2 + it.rar, core: it.up >= 3 ? it.up - 2 : 0 });
export const salvage = (it: Item) => ({ gel: 1 + it.rar, core: it.rar >= 2 ? it.rar - 1 : 0, gold: 4 + it.lvl * 2 * (it.rar + 1) });

export interface Save { gold: number; mats: Record<Mat, number>; bag: Item[]; eq: Partial<Record<Slot, Item>>; lvl: number; xp: number; best: number; mute: boolean }
const KEY = 'slimskogen.v1';
export const BAG = 24;
const fresh = (): Save => ({ gold: 0, mats: { gel: 0, core: 0, herb: 0 }, bag: [], eq: {}, lvl: 1, xp: 0, best: 0, mute: false });
export function load(): Save { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return s ? { ...fresh(), ...s } : fresh(); } catch { return fresh(); } }
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: play without saving */ } }
