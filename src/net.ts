import type { DataConnection, Peer as PeerT, PeerOptions } from 'peerjs';
import type { Ev, HeroSnap, LookEv, Msg } from './game/events';
import type { Game, Link } from './game/game';

const PROTO = 5,
  PREFIX = 'slimskogen-v2-',
  ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const MAX_PLAYERS = 4;
export type NetState = 'off' | 'opening' | 'open' | 'joining' | 'joined' | 'error';
/** What a guest may tell the referee. Everything else is decided by the host. */
const GUEST = new Set<Ev['t']>(['act', 'hit', 'phit', 'look', 'shout', 'heal', 'ouch', 'down', 'up', 'emote', 'home']);
const WHY: Record<string, string> = {
  'peer-unavailable': 'Fant ikke noe rom med den koden.',
  network: 'Får ikke kontakt med romtjenesten. Sjekk nettet og prøv igjen.',
  'server-error': 'Romtjenesten svarer ikke akkurat nå. Prøv igjen om litt.',
  'browser-incompatible': 'Nettleseren støtter ikke direkte tilkobling.',
  webrtc: 'Klarte ikke å koble dere direkte sammen. Prøv et annet nett.',
};

/** Star network: the host's machine is the referee, friends connect straight to it. No game server. */
export class Net implements Link {
  host = true;
  state: NetState = 'off';
  code = '';
  error = '';
  ping = 0;
  onState: () => void = () => {};
  private peer: PeerT | null = null;
  private conns = new Map<number, DataConnection>();
  private up: DataConnection | null = null;
  private out: Ev[] = [];
  private snapT = 0;
  private next = 1;
  private pingT = 0;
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
        if (this.peer === p && !p.destroyed) p.reconnect();
      });
      p.on('error', (e) => {
        if ((e.type as string) === 'unavailable-id') {
          this.state = 'off';
          void this.open();
          return;
        }
        if (this.state === 'opening') {
          this.close(true);
          this.set('error', WHY[e.type] ?? 'Klarte ikke å åpne rommet.');
        }
      });
    } catch {
      this.set('error', WHY.network);
    }
  }
  private guest(c: DataConnection) {
    let id = 0;
    c.on('data', (d) => {
      const m = d as Msg;
      if (m.t === 'hi') {
        const why =
          m.v !== PROTO
            ? 'Dere har ulik versjon av spillet. Last siden på nytt.'
            : this.conns.size + 1 >= MAX_PLAYERS
              ? 'Rommet er fullt.'
              : this.g.mode === 'run'
                ? 'Laget er ute på oppdrag. Prøv igjen når de er tilbake i byen.'
                : '';
        if (why) {
          void c.send({ t: 'full', why } satisfies Msg);
          setTimeout(() => c.close(), 400);
          return;
        }
        id = this.next++;
        this.conns.set(id, c);
        void c.send({
          t: 'welcome',
          p: id,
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
        const look = { ...m.look, p: id };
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
      if (m.t === 'me') {
        m.h[0] = id;
        this.g.heroes.get(id)?.read(m.h, this.g.clock);
      }
      if (m.t === 'ping') void c.send({ t: 'pong', at: m.at } satisfies Msg);
    });
    const gone = () => {
      if (!id || !this.conns.delete(id)) return;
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
    for (const [id, c] of this.conns) if (id !== from) void c.send({ t: 'evs', e: [e] } satisfies Msg);
  }

  async join(code: string): Promise<void> {
    code = code.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) {
      this.set('error', 'Koden er fire bokstaver.');
      return;
    }
    this.close(true);
    this.host = false;
    this.code = code;
    this.set('joining');
    try {
      const p = (this.peer = await this.make());
      p.on('error', (e) => {
        if (this.state === 'joining') {
          this.close(true);
          this.set('error', WHY[e.type] ?? 'Klarte ikke å koble til.');
        }
      });
      p.on('open', () => {
        const c = (this.up = p.connect(PREFIX + code, { reliable: true, serialization: 'json' })),
          late = setTimeout(() => {
            if (this.state === 'joining') {
              this.close(true);
              this.set('error', WHY.webrtc);
            }
          }, 15000);
        c.on('open', () => void c.send({ t: 'hi', v: PROTO, look: this.g.lookEv() } satisfies Msg));
        c.on('data', (d) => {
          const m = d as Msg,
            g = this.g;
          if (m.t === 'full') {
            clearTimeout(late);
            this.close(true);
            this.set('error', m.why);
          } else if (m.t === 'welcome') {
            clearTimeout(late);
            g.link = this;
            g.heroes.delete(g.me.id);
            g.me.id = m.p;
            g.heroes.set(m.p, g.me);
            for (const l of m.looks) g.apply(l);
            this.set('joined');
          } else if (m.t === 'evs') for (const e of m.e) g.apply(e);
          else if (m.t === 'snap') {
            g.readHeroes(m.h);
            g.readEnemies(m.e);
            g.remoteLeft = m.w[0];
            g.remote = m.w;
          } else if (m.t === 'pong') this.ping = Math.round(performance.now() - m.at);
        });
        const gone = () => {
          clearTimeout(late);
          if (this.state === 'joined') {
            this.close(true);
            this.g.onEvent('toast', { t: 'Mistet kontakten med verten', c: '#ff8a7a' });
            this.g.lostHost();
            this.set('off');
          }
        };
        c.on('close', gone);
        c.on('error', gone);
        c.on('iceStateChanged', (s) => {
          if (s === 'failed' || s === 'closed') gone();
        });
      });
    } catch {
      this.set('error', WHY.network);
    }
  }
  close(quiet = false) {
    for (const c of this.conns.values()) c.close();
    this.conns.clear();
    this.up?.close();
    this.up = null;
    const p = this.peer;
    this.peer = null;
    p?.destroy();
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
  tick(real: number) {
    if (this.out.length) {
      const m: Msg = { t: 'evs', e: this.out };
      if (this.host) for (const c of this.conns.values()) void c.send(m);
      else void this.up?.send(m);
      this.out = [];
    }
    this.snapT -= real;
    if (this.snapT > 0) return;
    this.snapT = 0.06;
    const g = this.g;
    if (this.host) {
      if (!this.conns.size) return;
      const m: Msg = { t: 'snap', at: 0, ...(g.snapshot() as { h: HeroSnap[]; e: number[][]; w: number[] }) };
      for (const c of this.conns.values()) if ((c.dataChannel?.bufferedAmount ?? 0) < 60000) void c.send(m);
    } else {
      void this.up?.send({ t: 'me', h: g.me.snap() } satisfies Msg);
      if ((this.pingT -= 0.06) < 0) {
        this.pingT = 2;
        void this.up?.send({ t: 'ping', at: performance.now() } satisfies Msg);
      }
    }
  }
}
