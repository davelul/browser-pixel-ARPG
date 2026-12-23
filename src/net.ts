import type { DataConnection, Peer as PeerT, PeerOptions } from 'peerjs';
import type { Ev, HeroSnap, LookEv, Msg } from './game/events';
import type { Game, Link } from './game/game';
import { Timeline } from './game/track';

const PROTO = 7,
  PREFIX = 'slimskogen-v2-',
  ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const MAX_PLAYERS = 4;
export type NetState = 'off' | 'opening' | 'open' | 'joining' | 'joined' | 'error';
/** What a guest may tell the referee. Everything else is decided by the host. */
const GUEST = new Set<Ev['t']>(['act', 'hit', 'phit', 'look', 'shout', 'heal', 'ouch', 'down', 'up', 'emote', 'cheer', 'home', 'here']);
const WHY: Record<string, string> = {
  'peer-unavailable': 'No room found with that code.',
  network: "Can't reach the room service. Check your connection and try again.",
  'server-error': "The room service isn't answering right now. Try again in a moment.",
  'browser-incompatible': "This browser doesn't support direct connections.",
  webrtc: "Couldn't connect you directly. Try another network.",
};

/** One message may hold about 16 kB. PeerJS drops the whole connection over a longer one, so lists are cut well before. */
const FULL = 9000;
function* parcels(out: Ev[]): Generator<Msg> {
  let e: Ev[] = [],
    n = 0;
  for (const v of out) {
    const l = JSON.stringify(v).length;
    if (n && n + l > FULL) {
      yield { t: 'evs', e };
      e = [];
      n = 0;
    }
    e.push(v);
    n += l;
  }
  if (n) yield { t: 'evs', e };
}
/** Seconds a guest keeps trying to get back in, and minutes a reloaded page remembers which room it was in. */
const RETRY = 30,
  REMEMBER = 10,
  MEMO = 'slimskogen.rom';
interface Memo {
  code: string;
  /** When the room was last alive, and when this page came back to it by itself. */
  at: number;
  back: number[];
}
const memo = {
  read(): Memo | null {
    try {
      return JSON.parse(sessionStorage.getItem(MEMO) ?? 'null') as Memo | null;
    } catch {
      return null;
    }
  },
  write(m: Memo | null) {
    try {
      if (m) sessionStorage.setItem(MEMO, JSON.stringify(m));
      else sessionStorage.removeItem(MEMO);
    } catch {
      /* private mode: a reload starts at the title */
    }
  },
};
/** Names this tab to the host, also after a reload. */
function tabKey() {
  const fresh = Math.random().toString(36).slice(2);
  try {
    const k = sessionStorage.getItem(MEMO + '.key') ?? fresh;
    sessionStorage.setItem(MEMO + '.key', k);
    return k;
  } catch {
    return fresh;
  }
}

/** Positions a second, and how many numbers fit in one network packet without being split. */
const RATE = 30,
  ROOM = 270;
/**
 * Positions travel beside the ordered channel. A lost packet is skipped instead of holding up everything behind it,
 * because the next one is already on its way. Both ends open the channel with the same number, so nothing is negotiated.
 */
class Fast {
  private ch: RTCDataChannel | null = null;
  constructor(
    private c: DataConnection,
    got: (d: ArrayLike<number>) => void,
  ) {
    try {
      const ch = c.peerConnection.createDataChannel('pos', { negotiated: true, id: 100, ordered: false, maxRetransmits: 0 });
      ch.binaryType = 'arraybuffer';
      ch.onmessage = (e) => got(new Float32Array(e.data as ArrayBuffer));
      this.ch = ch;
    } catch {
      /* the ordered channel still works */
    }
  }
  send(d: number[]) {
    if (this.ch?.readyState === 'open') {
      if (this.ch.bufferedAmount < 30000) this.ch.send(new Float32Array(d));
    } else if ((this.c.dataChannel?.bufferedAmount ?? 0) < 60000) void this.c.send({ t: 'pos', d } satisfies Msg);
  }
}
interface Guest {
  c: DataConnection;
  fast: Fast;
  line: Timeline;
  key: string;
  gone: () => void;
}
/** Star network: the host's machine is the referee, friends connect straight to it. No game server. */
export class Net implements Link {
  host = true;
  state: NetState = 'off';
  code = '';
  error = '';
  ping = 0;
  onState: () => void = () => {};
  private peer: PeerT | null = null;
  private conns = new Map<number, Guest>();
  private up: DataConnection | null = null;
  private fast: Fast | null = null;
  private out: Ev[] = [];
  private snapT = 0;
  private next = 1;
  private pingT = 0;
  private key = tabKey();
  /** While trying to get back in: when to give up. */
  private until = 0;
  constructor(private g: Game) {}
  get count() {
    return this.host ? this.conns.size + 1 : this.g.heroes.size;
  }
  private set(s: NetState, err = '') {
    this.state = s;
    this.error = err;
    this.onState();
  }

  private async make(id?: string) {
    // `?peer=host:port` points at another room service, for local testing or a server of your own.
    const { Peer } = await import('peerjs'),
      q = new URLSearchParams(location.search).get('peer'),
      o: PeerOptions = { debug: 0 };
    if (q) {
      const [host, port] = q.split(':');
      Object.assign(o, { host, port: +(port ?? 443), path: '/', secure: port === undefined || port === '443' });
    }
    return id ? new Peer(id, o) : new Peer(o);
  }
  async open(): Promise<void> {
    if (this.state === 'open' || this.state === 'opening') return;
    this.close(true);
    this.until = 0;
    memo.write(null);
    this.host = true;
    this.code = Array.from({ length: 4 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');
    this.set('opening');
    try {
      const p = (this.peer = await this.make(PREFIX + this.code));
      p.on('open', () => {
        this.g.link = this;
        this.set('open');
      });
      p.on('connection', (c) => this.guest(c));
      p.on('disconnected', () => {
        // The team plays on without the room service. It is only needed for the next one who joins.
        const again = () => {
          if (this.peer === p && !p.destroyed && p.disconnected) p.reconnect();
        };
        setTimeout(again, 1500);
      });
      p.on('error', (e) => {
        // Only while opening. Later it means the service has not noticed yet that our old line is dead.
        if ((e.type as string) === 'unavailable-id' && this.state === 'opening') {
          this.state = 'off';
          void this.open();
          return;
        }
        if (this.state === 'opening') {
          this.close(true);
          this.set('error', WHY[e.type] ?? "Couldn't open the room.");
        }
      });
    } catch {
      this.set('error', WHY.network);
    }
  }
  private guest(c: DataConnection) {
    let id = 0;
    const line = new Timeline(1 / RATE),
      /** [time, ...hero] */
      pos = (d: ArrayLike<number>) => {
        if (!id) return;
        const h = Array.from(d).slice(1) as unknown as HeroSnap;
        h[0] = id;
        line.heard(d[0], this.now);
        this.g.heroes.get(id)?.read(h, d[0], line);
      };
    let fast: Fast | null = null;
    c.on('open', () => (fast ??= new Fast(c, pos)));
    c.on('data', (d) => {
      const m = d as Msg;
      if (m.t === 'hi') {
        if (id) return;
        // The same tab again: its page was reloaded, and the old line has not timed out yet.
        for (const o of [...this.conns.values()])
          if (o.key === m.k) {
            o.gone();
            o.c.close();
          }
        const why =
          m.v !== PROTO
            ? 'You have different versions of the game. Reload the page.'
            : this.conns.size + 1 >= MAX_PLAYERS
              ? 'The room is full.'
              : '';
        if (why) {
          void c.send({ t: 'full', why } satisfies Msg);
          setTimeout(() => c.close(), 400);
          return;
        }
        // What is still waiting to be sent is already part of what the newcomer is told.
        this.flush();
        id = this.next++;
        const map = this.g.whereabouts(),
          at = map.re ? this.g.beside() : m.look,
          look = { ...m.look, p: id, x: at.x, z: at.z },
          story = this.g.story(id, at);
        this.conns.set(id, { c, fast: (fast ??= new Fast(c, pos)), line, key: m.k, gone });
        void c.send({
          t: 'welcome',
          p: id,
          map,
          looks: [
            this.g.lookEv(),
            ...[...this.g.heroes.values()]
              .filter((h) => !h.mine)
              .map((h): LookEv => ({
                t: 'look',
                p: h.id,
                name: h.name,
                cls: h.cls,
                gear: h.gear,
                lvl: h.lvl,
                hp: h.max,
                x: h.pos.x,
                z: h.pos.z,
              })),
          ],
        } satisfies Msg);
        for (const q of parcels(story)) void c.send(q);
        this.g.apply(look);
        this.relay(look, id);
        this.onState();
        return;
      }
      if (!id) return;
      if (m.t === 'evs')
        for (const e of m.e) {
          if (!GUEST.has(e.t)) continue;
          if ('p' in e) (e as { p: number }).p = id;
          this.g.apply(e);
          if (e.t !== 'home' && e.t !== 'phit') this.relay(e, id);
        }
      if (m.t === 'pos') pos(m.d);
      if (m.t === 'ping') void c.send({ t: 'pong', at: m.at } satisfies Msg);
    });
    const gone = () => {
      if (!id || this.conns.get(id)?.c !== c) return;
      this.conns.delete(id);
      const e: Ev = { t: 'leave', p: id };
      this.g.apply(e);
      this.relay(e, id);
      this.onState();
    };
    c.on('close', gone);
    c.on('error', gone);
    c.on('iceStateChanged', (s) => {
      if (s === 'failed' || s === 'closed') gone();
    });
  }
  private relay(e: Ev, from: number) {
    for (const [id, { c }] of this.conns) if (id !== from) void c.send({ t: 'evs', e: [e] } satisfies Msg);
  }

  /** The room this tab was in before the page was loaded again. `now` is false if that keeps happening. */
  memory(): { code: string; now: boolean } | null {
    const m = memo.read();
    if (!m || Date.now() - m.at > REMEMBER * 60000) return null;
    const back = m.back.filter((t) => Date.now() - t < 5 * 60000);
    memo.write({ ...m, back: [...back, Date.now()] });
    return { code: m.code, now: back.length < 3 };
  }
  private remember() {
    memo.write({ code: this.code, at: Date.now(), back: memo.read()?.back ?? [] });
  }
  /** No contact. Try again for a while if we were on the team already, otherwise say why. */
  private failed(why: string, final = false) {
    const code = this.code,
      back = this.until > 0;
    this.close(true);
    if (back && !final && this.now < this.until) {
      this.code = code;
      this.set('joining');
      setTimeout(() => {
        if (this.state === 'joining' && this.until && !this.peer) void this.dial(code);
      }, 1500);
      return;
    }
    this.until = 0;
    if (back) {
      memo.write(null);
      this.g.lostHost();
      this.g.onEvent('toast', { t: why, c: '#ff8a7a' });
    }
    this.set('error', why);
  }
  /** `back` keeps trying for a while, for a page that was on the team a moment ago. */
  async join(code: string, back = false): Promise<void> {
    code = code.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) {
      this.set('error', 'The code is four letters.');
      return;
    }
    this.until = back ? this.now + RETRY : 0;
    await this.dial(code);
  }
  private async dial(code: string) {
    this.close(true);
    this.host = false;
    this.code = code;
    this.set('joining');
    try {
      const p = await this.make();
      if (this.state !== 'joining' || this.peer) {
        p.destroy();
        return;
      }
      this.peer = p;
      p.on('error', (e) => {
        if (this.peer === p && this.state === 'joining') this.failed(WHY[e.type] ?? "Couldn't connect.");
      });
      p.on('open', () => {
        const c = (this.up = p.connect(PREFIX + code, { reliable: true, serialization: 'json' })),
          late = setTimeout(() => {
            if (this.peer === p && this.state === 'joining') this.failed(WHY.webrtc);
          }, 15000);
        c.on('open', () => {
          this.seen = -1;
          this.g.line = new Timeline(1 / RATE);
          this.fast = new Fast(c, (d) => this.heard(d));
          void c.send({ t: 'hi', v: PROTO, k: this.key, look: this.g.lookEv() } satisfies Msg);
        });
        c.on('data', (d) => {
          const m = d as Msg,
            g = this.g;
          if (m.t === 'full') {
            clearTimeout(late);
            // From a room we are in, this means the host closed it.
            if (this.state === 'joined') this.until = this.now;
            this.failed(m.why, true);
          } else if (m.t === 'welcome') {
            clearTimeout(late);
            g.link = this;
            g.heroes.delete(g.me.id);
            g.me.id = m.p;
            g.heroes.set(m.p, g.me);
            g.trip = m.map.trip;
            for (const l of m.looks) g.apply(l);
            // In town everybody is already in the right place
            if (m.map.id !== 'town' || g.mode === 'run') g.apply(m.map);
            this.until = 0;
            this.remember();
            this.set('joined');
          } else if (m.t === 'evs') for (const e of m.e) g.apply(e);
          else if (m.t === 'pos') this.heard(m.d);
          else if (m.t === 'pong') this.ping = Math.round(performance.now() - m.at);
        });
        const gone = () => {
          clearTimeout(late);
          if (this.up !== c) return;
          if (this.state === 'joined') {
            // Stay where we are and try to get back in before giving up the trip.
            this.until = this.now + RETRY;
            this.g.onEvent('toast', { t: 'Lost contact with the host. Reconnecting …', c: '#ff8a7a' });
          }
          if (this.state !== 'error') this.failed('Lost contact with the host.');
        };
        c.on('close', gone);
        c.on('error', gone);
        c.on('iceStateChanged', (s) => {
          if (s === 'failed' || s === 'closed') gone();
        });
      });
    } catch {
      this.failed(WHY.network);
    }
  }
  close(quiet = false) {
    if (!quiet) {
      this.until = 0;
      memo.write(null);
    }
    const team = [...this.conns.values()];
    for (const { c } of team) void c.send({ t: 'full', why: 'The host closed the room.' } satisfies Msg);
    this.conns.clear();
    // Forget the line first, so its closing is not taken for a lost one
    const up = this.up;
    this.up = null;
    up?.close();
    this.fast = null;
    const p = this.peer;
    this.peer = null;
    // The goodbye needs a moment to get out
    if (team.length) setTimeout(() => p?.destroy(), 400);
    else p?.destroy();
    this.out = [];
    if (this.g.link === this) this.g.alone();
    this.host = true;
    this.next = 1;
    if (!quiet) this.set('off');
    else this.state = 'off';
  }

  // ---- called by the game
  send(e: Ev) {
    this.out.push(JSON.parse(JSON.stringify(e)) as Ev);
  }
  private get now() {
    return performance.now() / 1000;
  }
  /** [time, n, ...world, heroes, ...10 each, then length and numbers for each enemy] */
  private heard(d: ArrayLike<number>) {
    const g = this.g,
      a = Array.from(d),
      at = a[0];
    let i = 1;
    const take = (n: number) => a.slice(i, (i += n)),
      w = take(a[i++]);
    g.line.heard(at, this.now);
    if (w.length && at > this.seen) {
      this.seen = at;
      g.readWorld(w);
    }
    const h: HeroSnap[] = [],
      e: number[][] = [];
    for (let n = a[i++]; n > 0; n--) h.push(take(10) as unknown as HeroSnap);
    while (i < a.length) e.push(take(a[i++]));
    g.readHeroes(h, at);
    g.readEnemies(e, at);
  }
  private seen = -1;
  /** Start of a frame: move the playback clocks before anybody is placed by them. */
  begin(real: number) {
    const now = this.now;
    if (this.host) for (const o of this.conns.values()) o.line.advance(real, now);
    else this.g.line.advance(real, now);
  }
  private flush() {
    const out = this.out;
    if (!out.length) return;
    this.out = [];
    for (const m of parcels(out)) {
      if (this.host) for (const { c } of this.conns.values()) void c.send(m);
      else void this.up?.send(m);
    }
  }
  tick(real: number) {
    this.flush();
    this.snapT -= real;
    if (this.snapT > 0.004) return;
    this.snapT = Math.max(0, this.snapT + 1 / RATE);
    const g = this.g;
    if (this.host) {
      if (!this.conns.size) return;
      const at = this.now,
        { h, e, w } = g.snapshot(),
        all: number[][] = [];
      let d = [at, w.length, ...w, h.length, ...h.flat()];
      // Each packet makes sense on its own, so losing one only affects the enemies inside it.
      for (const q of e) {
        if (d.length + q.length + 1 > ROOM) {
          all.push(d);
          d = [at, 0, 0];
        }
        d.push(q.length, ...q);
      }
      all.push(d);
      for (const o of this.conns.values()) for (const p of all) o.fast.send(p);
    } else {
      // On the way to another map our position still belongs to the last one
      if (!g.busy) this.fast?.send([this.now, ...g.me.snap()]);
      if ((this.pingT -= 1 / RATE) < 0) {
        this.pingT = 2;
        this.remember();
        void this.up?.send({ t: 'ping', at: performance.now() } satisfies Msg);
      }
    }
  }
}
