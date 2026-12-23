import type { Haz } from '../combat/hazards';
import type { Cls, Gear } from '../entities/gear';
import type { Affix } from '../entities/enemy';
import type { MapId } from '../world/maps';
import type { FeatId } from '../world/feats';
import type { PropKind } from '../world/props';
import type { Unique } from './catalog';
import type { Element, SynId } from './data';
import type { FuseId } from './spells';

/** Conditions a hit leaves behind. Seconds, except chill (0..1) and pull (speed). */
export interface St {
  burn?: number;
  dps?: number;
  chill?: number;
  frost?: number;
  shock?: number;
  sunder?: number;
  stun?: number;
  slow?: number;
  pull?: number;
  bleed?: number;
  bdps?: number;
}
export interface HitEv {
  t: 'hit';
  p: number;
  id: number;
  d: number;
  el: Element;
  x: number;
  z: number;
  kb: number;
  c: boolean;
  cut: 'h' | 'd' | 'v';
  sy: number;
  /** Balance damage, upward launch and whether it was a heavy blow. */
  po?: number;
  up?: number;
  st?: St;
}
/** The rogue's shadows: a clone for n seconds (c at most, b bursts), what a dash leaves (n strong), a trade, or a dark ground. */
export interface UmbraEv {
  t: 'umbra';
  p: number;
  k: 'clone' | 'wake' | 'swap' | 'pool';
  x: number;
  z: number;
  n: number;
  c?: number;
  b?: number;
}
export interface ActEv {
  t: 'act';
  p: number;
  a: string;
  f: number;
  tx: number;
  tz: number;
  sp: number;
  n: number;
  r: number;
}
export interface LookEv {
  t: 'look';
  p: number;
  name: string;
  cls: Cls;
  gear: Gear;
  lvl: number;
  hp: number;
  x: number;
  z: number;
}
/** One line of truth about what happened. The same handler runs on every machine. */
export type Ev =
  | ActEv
  | HitEv
  | LookEv
  | {
      t: 'spawn';
      id: number;
      k: string;
      x: number;
      z: number;
      l: number;
      s: number;
      a: Affix;
      n: number;
      fx?: number;
      fz?: number;
      nd?: boolean;
    }
  | { t: 'haz'; h: Haz }
  | { t: 'cancel'; id: number }
  | { t: 'stag'; id: number; d: number }
  /** A boss sets a riddle: what to do and the seconds left. No seconds means it is over. `n` riddles have been left unsolved. */
  | { t: 'trial'; x: string; d: number; n: number }
  | { t: 'tick'; id: number; d: number; p: number; k?: number }
  | { t: 'brk'; id: number }
  /** Two elements cast after one another made formula k, at level n. */
  | { t: 'fuse'; p: number; k: FuseId; x: number; z: number; n: number }
  /** The rogue goes out of sight for `n` seconds. */
  | { t: 'veil'; p: number; n: number }
  | UmbraEv
  | { t: 'slam'; id: number; w: 'wall' | 'foe' | 'floor'; d: number; p: number; x: number; z: number }
  | { t: 'syn'; id: number; s: SynId; p: number; q: number; d: number; hits: [number, number][] }
  | { t: 'dead'; id: number; p: number; x: number; z: number; f: number; cut: 'h' | 'd' | 'v'; b: number; eat?: boolean }
  | { t: 'wave'; n: number; of: number; cursed: boolean }
  /** `q` skips the entrance, for someone who joins while the fight is on. */
  | { t: 'boss'; id: number; q?: boolean }
  | { t: 'bossdead'; x: number; z: number }
  /** The next place to go (go), or the task that starts there (do). i past the last zone is the boss. */
  | { t: 'zone'; i: number; s: 'go' | 'do' }
  /** A detour was found (0) or emptied (1). */
  | { t: 'side'; i: number; s: number }
  /** Everyone fell: stand up again where place i begins. */
  | { t: 'again'; i: number; n: number }
  | { t: 'clear'; n: number }
  | { t: 'win' }
  /** A surprise begins (s 0), moves on (1), is won (2) or lost (3). `d` seconds are left, `c` of `n` are done. */
  | { t: 'feat'; k: FeatId; s: number; d: number; n: number; c: number; x: number; z: number }
  /** A rare monster appears (0) or falls (1). */
  | { t: 'elite'; id: number; a: Affix; s: number }
  /** Something to pick up at x, z. Every hero gets a share of their own. */
  | { t: 'boon'; k: string; x: number; z: number; n: number }
  /** Hero p takes blessing n. */
  | { t: 'bless'; p: number; n: number }
  /** A monster slips away without falling. */
  | { t: 'gone'; id: number }
  /** `n` is how often the team has fallen before, for heroes who joined along the way. */
  | { t: 'lose'; n: number }
  /** `re` means the team is already there, so a hero coming back carries on the same trip. */
  | { t: 'map'; id: MapId; tier: number; trip: number; re?: boolean; up?: number }
  /** Hero p has finished loading trip n and steps out of the portal at x, z. */
  | { t: 'here'; p: number; x: number; z: number; n: number }
  /** Stand here, `s` seconds into the trip. Sent to a hero who joins along the way. */
  | { t: 'put'; p: number; x: number; z: number; s: number }
  | { t: 'prop'; id: number; k: PropKind; x: number; z: number; s: number }
  | { t: 'pset'; id: number; s: number }
  | { t: 'pdrop'; k?: string }
  | { t: 'phit'; id: number; p: number }
  | { t: 'down'; p: number }
  | { t: 'up'; p: number; by: number }
  | { t: 'leave'; p: number }
  | { t: 'say'; x: string; c: string }
  | { t: 'snd'; n: string; v: number; k: number; x?: number; z?: number }
  | { t: 'shout'; p: number; x: number; z: number }
  | { t: 'heal'; p: number; k: number }
  | { t: 'emote'; p: number; n: number }
  /** A hero reached level n, or found the legendary u. */
  | { t: 'cheer'; p: number; k: 'level' | 'legend'; n: number; u?: Unique }
  | { t: 'ouch'; p: number; d: number }
  | { t: 'home' };
/** Pos, facing, state and life of one hero, a few times a second. */
export type HeroSnap = [
  p: number,
  x: number,
  z: number,
  f: number,
  vx: number,
  vz: number,
  hp: number,
  max: number,
  flags: number,
  shield: number,
];
export type Msg =
  | { t: 'ev'; e: Ev }
  | { t: 'evs'; e: Ev[] }
  /** A position packet, sent this way only while the fast channel is not open. */
  | { t: 'pos'; d: number[] }
  /** `k` is the same for one browser tab even after a reload, so the host knows who is back. */
  | { t: 'hi'; v: number; k: string; look: LookEv }
  | { t: 'welcome'; p: number; looks: LookEv[]; map: Extract<Ev, { t: 'map' }> }
  | { t: 'full'; why: string }
  | { t: 'ping'; at: number }
  | { t: 'pong'; at: number };
