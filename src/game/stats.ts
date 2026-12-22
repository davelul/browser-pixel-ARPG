import type { Cls } from '../entities/gear';
import { ABILITIES } from './data';
import { bookPower } from './spells';
import { SETS, SLOTS, statOf, type BrewId, type Char, type PowerId, type SetId, type Stat, type Unique } from './items';

/** Everything combat needs to know about one hero, worked out once when gear or talents change. */
export interface Sheet {
  cls: Cls;
  lvl: number;
  s: Record<Stat, number>;
  hp: number;
  uniq: Set<Unique>;
  /** Special powers from gear and sets, added up. */
  pow: Partial<Record<PowerId, number>>;
  t: (id: string) => number;
  rank: (id: string) => number;
  fire: number;
  burnT: number;
  blast: number;
  chill: number;
  frost: number;
  zeal: number;
}
export function sheet(c: Char, cls: Cls, brew: BrewId | '' = ''): Sheet {
  const s: Record<Stat, number> = {
      dmg: 11 + c.lvl * 1.7,
      hp: 0,
      armor: 0,
      crit: 8,
      critDmg: 60,
      speed: 0,
      move: 0,
      leech: 0,
      gold: 0,
      power: 0,
      cdr: 0,
      syn: 0,
    },
    uniq = new Set<Unique>(),
    pow: Sheet['pow'] = {},
    sets: Partial<Record<SetId, number>> = {},
    t = (id: string) => c.talents[id] ?? 0;
  for (const it of Object.values(c.eq))
    if (it) {
      for (const k in it.stats) s[k as Stat] += statOf(it, k as Stat);
      if (it.uniq) uniq.add(it.uniq);
      if (it.pow) pow[it.pow.id] = (pow[it.pow.id] ?? 0) + it.pow.n;
      if (it.set) sets[it.set] = (sets[it.set] ?? 0) + 1;
    }
  for (const id in sets)
    for (const b of SETS[id as SetId].bonus) if (sets[id as SetId]! >= b.n) pow[b.pow.id] = (pow[b.pow.id] ?? 0) + b.pow.n;
  let hpK = 1;
  if (cls === 'knight') {
    s.dmg *= 1 + t('edge') * 0.06;
    s.crit += t('eye') * 4;
    hpK += t('tough') * 0.08;
    s.armor += t('iron') * 8 + 6;
    s.power += t('might') * 8;
    s.critDmg += t('cruel') * 12;
    hpK += t('bulwark') * 0.08 + t('titan') * 0.3;
    s.armor *= 1 + t('bulwark') * 0.25;
    s.cdr += t('quick') * 5;
  } else if (cls === 'rogue' || cls === 'archer') {
    s.dmg *= 1 + t('edge') * 0.06;
    s.crit += t('eye') * 4 + (cls === 'rogue' ? 4 : 0);
    s.critDmg += t('cruel') * 12;
    hpK += t('tough') * 0.07;
    s.armor += cls === 'rogue' ? 3 : 0;
    s.move += t('swift') * 4 + (cls === 'rogue' ? 5 : 0);
    s.power += t('might') * 8;
    s.cdr += t('quick') * 5;
  } else {
    hpK += t('ward') * 0.06;
    s.armor += t('ward') * 5;
    s.speed += t('fingers') * 5;
    s.cdr += t('flow') * 5;
  }
  s.power += bookPower(c);
  s.syn += t('synergy') * 15 + (uniq.has('bond') ? 100 : 0);
  if (uniq.has('briefs')) s.dmg *= 1 + SLOTS.filter((k) => !c.eq[k]).length * 0.15;
  if (pow.patient) s.speed -= 15;
  if (brew === 'bear') hpK += 0.2;
  if (brew === 'fire') s.dmg *= 1.12;
  if (brew === 'hare') s.move += 10;
  if (brew === 'magpie') s.gold += 35;
  s.speed = Math.min(s.speed, 60);
  s.move = Math.min(s.move, 35) - t('titan') * 10 - (pow.stone ? 12 : 0);
  s.crit = Math.min(s.crit, 75);
  s.cdr = Math.min(s.cdr, 45);
  return {
    cls,
    lvl: c.lvl,
    s,
    hp: Math.round(
      ({ knight: 118, mage: 88, rogue: 100, archer: 92 }[cls] +
        (c.lvl - 1) * { knight: 8, mage: 10.5, rogue: 7, archer: 9.5 }[cls] +
        s.hp) *
        hpK,
    ),
    uniq,
    pow,
    t,
    rank: (id) => Math.max(1, c.ranks[id] ?? 1),
    fire: 1 + t('pyro') * 0.08,
    burnT: 1 + t('linger') * 0.25,
    blast: 1 + t('blast') * 0.15,
    chill: 1 + t('chill') * 0.15,
    frost: t('deep') * 0.5,
    zeal: t('zeal') ? 1.35 : 1,
  };
}
export const rankMul = (r: number) => 1 + (r - 1) * 0.18;
export const cooldown = (id: string, r: number, cdr: number) => ABILITIES[id].cd * (1 - (r - 1) * 0.04) * (1 - cdr / 100);
export const STYLE = ['', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'],
  STYLE_TXT = ['', 'Dugelig', 'Rask', 'Brutal', 'Aldeles rått', 'Strålende', 'Sinnssykt', 'Sagnomsust'];
export const styleOf = (v: number) => Math.min(7, v < 8 ? 0 : 1 + Math.floor(Math.pow((v - 8) / 22, 0.8)));
