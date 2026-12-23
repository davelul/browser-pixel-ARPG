import './wayfinding.css';
import { ABILITIES, abilitiesOf, rankCost, spent } from '../game/data';
import type { Game } from '../game/game';
import { fillShelf, fits, goodsWorth, price, score, store, type ShopId, type Stock } from '../game/items';
import { canLearn } from '../game/spells';
import { shut } from '../game/steps';
import { MAPS, MISSIONS } from '../world/maps';
import { edgeAt, heightAt, waterDepth } from '../world/terrain';
import { PATHS, SPOTS, type Spot, type SpotId } from '../world/town';
import { icon, img } from './icons';

type Write = (t: string, x: number, y: number, size: number, col: string) => void;
type P = { x: number; z: number };
const K = Math.SQRT1_2,
  /** Metres from the middle of the town map to its rim, and pixels per metre in the drawing underneath. */
  VIEW = 23.5,
  PX = 8,
  COL = { gear: '#ffcf6a', grow: '#c9a0ff', go: '#7ad0ff' },
  GROUP: [Spot['kind'], string][] = [
    ['go', 'Go'],
    ['grow', 'Get stronger'],
    ['gear', 'Buy and sell'],
  ],
  SHOPS: ShopId[] = ['smith', 'armor', 'tailor', 'staves', 'jewel', 'trader'];
const spotOf = (id: SpotId) => SPOTS.find((s) => s.id === id)!,
  at = (s: Spot) => s.npc ?? s,
  many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Shops whose shelves hold nothing this hero can wear. */
export function uselessFor(cls: string, id: SpotId) {
  const wood = cls === 'mage' || cls === 'archer';
  return (id === 'smith' && wood) || (id === 'staves' && !wood) || (id === 'armor' && cls === 'mage');
}

/** What is worth doing in town right now, the most useful first. The gate always comes last. */
export function errands(g: Game): { id: SpotId; why: string }[] {
  const v = g.save,
    c = g.char,
    out: { id: SpotId; why: string }[] = [],
    next = MISSIONS[Math.min(v.unlocked, MISSIONS.length - 1)],
    gate = { id: 'portal' as const, why: v.unlocked ? `Next mission: ${MAPS[next].name}` : 'Start your first mission' };
  if (!v.unlocked && c.lvl < 2) return [gate];
  const points = c.lvl - 1 - spent(v.cls, c.talents);
  if (points > 0) out.push({ id: 'mentor', why: `${many(points, 'talent point')} to spend` });
  const fresh = abilitiesOf(v.cls).filter((a) => !c.ranks[a.id] && canLearn(v, a.id));
  if (fresh.length) {
    const a = fresh.sort((p, q) => rankCost(ABILITIES[p.id], 0) - rankCost(ABILITIES[q.id], 0))[0];
    out.push({ id: 'runes', why: `You can learn ${a.name}` });
  }
  const worth = goodsWorth(v.goods);
  if (worth) out.push({ id: 'trader', why: `Sell your materials for ${worth} gold` });
  // only the best buy in town, or every shop would call out at once
  let best = 0,
    shop: SpotId | null = null;
  for (const id of SHOPS) {
    if (uselessFor(v.cls, id) || shut(v, id)) continue;
    for (const it of (v.stock as Partial<Record<string, Stock>>)[id === 'jewel' ? id : `${id}-${v.cls}`]?.items ?? []) {
      if (!it || !fits(it, v.cls) || price(it) * (id === 'trader' ? 1.25 : 1) > v.gold) continue;
      const worn = c.eq[it.slot],
        gain = score(it) - (worn ? score(worn) * 1.1 : 0);
      if (gain > best) {
        best = gain;
        shop = id;
      }
    }
  }
  if (shop && !out.some((o) => o.id === shop)) out.push({ id: shop, why: 'An upgrade you can afford' });
  return [...out.filter((o) => !shut(v, o.id)), gate];
}

/** Helps the hero find the way in town: signs over the keepers, a map, and a golden trail to what is worth doing. */
export class Wayfinder {
  private bar = document.createElement('div');
  /** Lies unseen over the round map, so it can be pressed. */
  private dot = document.createElement('button');
  private panel = document.createElement('div');
  private big = document.createElement('canvas');
  private open = false;
  private base: HTMLCanvasElement | null = null;
  private map: unknown = null;
  private pics = new Map<string, HTMLImageElement>();
  /** The place the player chose on the map. Until then the trail follows the first errand. */
  private want: SpotId | null = null;
  /** Errands already looked at since coming home. They no longer call for attention. */
  private seen = new Set<string>();
  private list: { id: SpotId; why: string }[] = [];
  private t = 0;
  private line: P[] = [];
  private html = '';
  private place = '';
  /** Parts of the screen that belong to the bars and buttons, as left, top, right, bottom. */
  private taken: number[][] = [];
  /** Where signs stand this frame, so chatter in the street can keep off them. */
  signsAt: { x: number; y: number }[] = [];

  constructor(private g: Game) {
    this.bar.id = 'way';
    this.dot.id = 'waydot';
    this.dot.className = 'hide';
    this.dot.ariaLabel = 'Town map';
    this.panel.id = 'waymap';
    this.panel.className = 'hide';
    document.querySelector('#hud')!.append(this.bar, this.dot);
    document.body.append(this.panel);
    for (const b of [this.bar, this.dot]) b.addEventListener('click', () => this.toggle());
    this.panel.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-to]');
      if (b) this.go(b.dataset.to as SpotId);
      else if (e.target === this.panel || (e.target as HTMLElement).closest('.x')) this.toggle(false);
      else if (e.target === this.big) this.pick(e);
    });
    addEventListener(
      'keydown',
      (e) => {
        if (e.target instanceof HTMLInputElement || e.repeat) return;
        if (this.open && e.code === 'Escape') {
          e.stopImmediatePropagation();
          this.toggle(false);
        } else if (e.code === 'KeyM' && this.on) this.toggle();
      },
      true,
    );
  }
  private get on() {
    return this.g.mode === 'town' && !this.g.cine.on && !document.body.classList.contains('menu');
  }
  private toggle(v = !this.open) {
    if (v && !this.on) return;
    this.open = v;
    this.panel.classList.toggle('hide', !v);
    this.g.snd.play(v ? 'page' : 'ui', 0.7);
    if (v) this.fill();
  }
  private go(id: SpotId) {
    this.want = id;
    this.t = 0;
    this.toggle(false);
  }
  private pick(e: MouseEvent) {
    const r = this.big.getBoundingClientRect(),
      s = r.width / 2 / VIEW,
      u = (e.clientX - r.left - r.width / 2) / s,
      v = (e.clientY - r.top - r.height / 2) / s,
      hit = SPOTS.map((q) => ({ q, d: Math.hypot((at(q).x - at(q).z) * K - u, (at(q).x + at(q).z) * K - v) })).sort((a, b) => a.d - b.d)[0];
    if (hit.d < 3) this.go(hit.q.id);
  }
  /** The panel: the whole town on one side, every place and what it is for on the other. */
  private fill() {
    const why = new Map(this.list.filter((e) => e.id !== 'portal').map((e) => [e.id, e.why]));
    this.panel.innerHTML = `<div class="box"><header><h2>Lanternheim</h2><button class="x" aria-label="Close">✕</button></header><div class="in"><div class="pic"></div><div class="places">${GROUP.map(
      ([k, t]) =>
        `<h3 style="--c:${COL[k]}">${t}</h3>${SPOTS.filter((s) => s.kind === k)
          .map(
            (s) =>
              `<button data-to="${s.id}" style="--c:${COL[k]}" class="${uselessFor(this.g.save.cls, s.id) || shut(this.g.save, s.id) ? 'dim' : ''}">${img(s.icon)}<span><b>${s.name}</b>${s.who ? `<i>${s.who}</i>` : ''}<small>${shut(this.g.save, s.id) ? `${img('lock')}${shut(this.g.save, s.id)}` : uselessFor(this.g.save.cls, s.id) ? 'Nothing for your hero' : why.get(s.id) ? `<em>${why.get(s.id)}</em>` : s.sub}</small></span></button>`,
          )
          .join('')}`,
    ).join('')}</div></div><p>Choose a place, and a golden trail shows the way.</p></div>`;
    this.panel.querySelector('.pic')!.append(this.big);
  }

  // ------------------------------------------------------------------ thinking
  private refresh() {
    const g = this.g,
      near = g.near?.spot?.id;
    if (this.map !== g.map) {
      this.map = g.map;
      this.base = null;
      this.want = null;
      this.seen.clear();
      if (this.open) this.toggle(false);
    }
    // every shelf is filled on the way in, so the map can tell where something better is for sale
    if (g.save.unlocked) {
      const all = g.save.stock as Partial<Record<string, Stock>>;
      for (const id of SHOPS) {
        const key = id === 'jewel' ? id : `${id}-${g.save.cls}`;
        if (all[key]) continue;
        const old = g.save.stock[id];
        all[key] = old?.cls === g.save.cls ? old : fillShelf(id, g.char.lvl, g.save.cls);
        store(g.save);
      }
    }
    this.list = errands(g);
    if (near && document.body.classList.contains('menu')) {
      for (const e of this.list) if (e.id === near) this.seen.add(e.id + e.why);
      if (near === this.want) this.want = null;
    }
    this.list = this.list.filter((e) => e.id === 'portal' || !this.seen.has(e.id + e.why));
    if (near && near === this.want) this.want = null;
    this.line = this.route(spotOf(this.goal.id));
    this.taken = ['#vitals', '#way', '#top'].map((k) => {
      const b = document.querySelector(k)!.getBoundingClientRect();
      return [b.left, b.top, b.right, b.bottom];
    });
  }
  private get goal() {
    const w = this.want;
    return w ? (this.list.find((e) => e.id === w) ?? { id: w, why: spotOf(w).sub }) : (this.list[0] ?? { id: 'portal' as const, why: '' });
  }
  private clear(a: P, b: P) {
    const L = Math.hypot(b.x - a.x, b.z - a.z),
      n = Math.ceil(L / 0.35),
      p = this.g.me.pos.clone();
    for (let i = 1; i <= n; i++) {
      const x = a.x + ((b.x - a.x) * i) / n,
        z = a.z + ((b.z - a.z) * i) / n;
      p.set(x, 0, z);
      this.g.map.collide(p, 0.3);
      if (Math.hypot(p.x - x, p.z - z) > 0.12) return false;
    }
    return true;
  }
  /** Along the streets the townspeople use, cutting every corner that is free. */
  private route(s: Spot): P[] {
    const me = { x: this.g.me.pos.x, z: this.g.me.pos.z },
      to = { x: s.x, z: s.z };
    if (this.clear(me, to)) return [me, to];
    const close = (p: P) =>
        PATHS.map((n, i) => ({ i, d: Math.hypot(n.x - p.x, n.z - p.z) }))
          .sort((a, b) => a.d - b.d)
          .find((q, k) => k > 4 || this.clear(p, PATHS[q.i]))!.i,
      a = close(me),
      b = close(to),
      far = PATHS.map(() => 1e9),
      from = PATHS.map(() => -1),
      todo = new Set(PATHS.keys());
    far[a] = 0;
    while (todo.size) {
      const i = [...todo].reduce((p, q) => (far[q] < far[p] ? q : p));
      todo.delete(i);
      if (i === b || far[i] > 1e8) break;
      for (const j of PATHS[i].to) {
        const d = far[i] + Math.hypot(PATHS[i].x - PATHS[j].x, PATHS[i].z - PATHS[j].z);
        if (d < far[j]) {
          far[j] = d;
          from[j] = i;
        }
      }
    }
    const nodes: P[] = [to];
    for (let i = b; i >= 0; i = from[i]) nodes.unshift(PATHS[i]);
    const out: P[] = [me];
    for (let i = 0; i < nodes.length;) {
      let k = nodes.length - 1;
      while (k > i && !this.clear(out[out.length - 1], nodes[k])) k--;
      out.push(nodes[k]);
      i = k + 1;
    }
    return out;
  }

  // ------------------------------------------------------------------ drawing
  private pic(n: string) {
    let p = this.pics.get(n);
    if (!p) {
      p = new Image();
      p.src = icon(n);
      this.pics.set(n, p);
    }
    return p.complete && p.naturalWidth ? p : null;
  }
  private badge(x: CanvasRenderingContext2D, s: Spot, a: number, b: number, r: number, lit: boolean) {
    for (const [c, m] of [
      ['#08070b', r + 2.5],
      [COL[s.kind], r + 0.5],
      [lit ? '#4a3a1c' : '#1d1a28', r - 1.5],
    ] as const) {
      x.fillStyle = c;
      x.beginPath();
      x.arc(a, b, m, 0, 7);
      x.fill();
    }
    const p = this.pic(s.icon);
    if (p) x.drawImage(p, a - r * 0.78, b - r * 0.78, r * 1.56, r * 1.56);
  }
  /** Call once per frame in town. `spot` is where the round map belongs, S the size of ordinary text. */
  draw(x: CanvasRenderingContext2D, S: number, spot: { x: number; y: number; r: number }, write: Write, dt: number) {
    if ((this.t -= dt) <= 0 || this.map !== this.g.map) {
      this.t = 0.3;
      this.refresh();
    }
    if (this.open && !this.on) this.toggle(false);
    const goal = this.goal,
      s = spotOf(goal.id),
      html = `${img(s.icon)}<span><b>${s.name}</b><small>${goal.why}</small></span><kbd>M</kbd>`;
    if (html !== this.html) this.bar.innerHTML = this.html = html;
    this.trail(x, S * 0.85);
    this.signs(x, S, spot, write);
    this.chart(x, spot.x, spot.y, spot.r, false);
    const place = `left:${spot.x - spot.r}px;top:${spot.y - spot.r}px;width:${spot.r * 2}px;height:${spot.r * 2}px`;
    if (place !== this.place) this.dot.style.cssText = this.place = place;
    this.dot.classList.remove('hide');
    if (this.open) {
      const w = this.big.clientWidth || 380,
        r = Math.min(devicePixelRatio || 1, 2);
      if (this.big.width !== Math.round(w * r)) this.big.width = this.big.height = Math.round(w * r);
      const c = this.big.getContext('2d')!;
      c.setTransform(r, 0, 0, r, 0, 0);
      c.clearRect(0, 0, w, w);
      this.chart(c, w / 2, w / 2, w / 2 - 4, true);
    }
  }
  hide() {
    this.dot.classList.add('hide');
    if (this.open) this.toggle(false);
    if (this.html) this.bar.innerHTML = this.html = '';
  }
  private signs(x: CanvasRenderingContext2D, S: number, map: { x: number; y: number; r: number }, write: Write) {
    const g = this.g,
      q = { x: 0, y: 0 },
      W = innerWidth,
      H = innerHeight,
      goal = this.goal.id,
      hop = Math.abs(Math.sin(performance.now() / 260)) * 6,
      busy = new Set(this.list.map((e) => e.id)),
      roof = Math.max(...this.taken.map((b) => b[3])) + S * 2,
      free = (X: number, Y: number) =>
        Math.hypot(X - map.x, Y - map.y) > map.r + S * 1.6 &&
        !this.taken.some(([l, t, r, b]) => X > l - S * 1.6 && X < r + S * 1.6 && Y > t - S && Y - S * 2.4 < b);
    this.signsAt = [];
    for (const s of SPOTS) {
      const p = at(s),
        near = g.near?.spot === s,
        lit = s.id === goal;
      g.pipe.toScreen({ x: p.x, y: heightAt(p.x, p.z) + (s.id === 'portal' ? 5.2 : s.id === 'mirror' ? 3.4 : 2.45), z: p.z } as never, q);
      if (q.x > 30 && q.x < W - 30 && q.y > S * 2.4 && q.y < H - 30 && free(q.x, q.y)) {
        const closed = !!shut(g.save, s.id),
          off = closed || (uselessFor(g.save.cls, s.id) && !near),
          r = S * (near || lit ? 0.92 : 0.78),
          y = q.y;
        this.signsAt.push({ x: q.x, y: y - S });
        x.globalAlpha = off ? 0.55 : 1;
        write(s.name, q.x, y, S * (near || lit ? 1 : 0.86), lit ? '#ffe08a' : '#fbf5e6');
        if (s.who && Math.hypot(p.x - g.me.pos.x, p.z - g.me.pos.z) < 7) write(s.who, q.x, y + S * 0.76, S * 0.66, '#d8c8a0');
        this.badge(x, closed ? { ...s, icon: 'lock' } : s, q.x, y - S * 0.62 - r - (lit ? hop : 0), r, lit);
        if (busy.has(s.id) && s.id !== 'portal') write('!', q.x + r * 1.15, y - S * 0.62 - r * 1.7 - (lit ? hop : 0), S * 1.15, '#ffd86a');
        x.globalAlpha = 1;
      } else if (lit) {
        // the goal is out of the picture: its badge waits at the edge with an arrow
        const cx = W / 2,
          cy = H / 2,
          a = Math.atan2(q.y - cy, q.x - cx),
          up = Math.sin(a) < 0 ? cy - roof : H / 2 - 92,
          k = Math.min((W / 2 - 64) / Math.abs(Math.cos(a) || 1e-3), up / Math.abs(Math.sin(a) || 1e-3)) - hop,
          X = cx + Math.cos(a) * k,
          Y = cy + Math.sin(a) * k;
        x.save();
        x.translate(X, Y);
        x.rotate(a);
        for (const [col, m] of [
          ['#08070b', 1.25],
          ['#ffd86a', 1],
        ] as const) {
          x.fillStyle = col;
          x.beginPath();
          x.moveTo(S * (1.55 + 0.28 * m), 0);
          x.lineTo(S * 1.05, S * 0.52 * m);
          x.lineTo(S * 1.05, -S * 0.52 * m);
          x.fill();
        }
        x.restore();
        this.badge(x, s, X, Y, S * 0.92, true);
        write(s.name, X, Y + S * 1.6, S * 0.86, '#ffe08a');
      }
    }
  }
  /** Golden chevrons that run along the streets from the hero towards the goal. */
  private trail(x: CanvasRenderingContext2D, S: number) {
    const g = this.g,
      q = { x: 0, y: 0 },
      l = [{ x: g.me.pos.x, z: g.me.pos.z }, ...this.line.slice(1)],
      t = (performance.now() / 650) % 1,
      SHOW = 8;
    let i = 0,
      done = 0;
    const last = l.reduce((p, c, n) => (n ? p + Math.hypot(c.x - l[n - 1].x, c.z - l[n - 1].z) : 0), 0);
    if (last < 2.4 || g.near?.spot?.id === this.goal.id) return;
    for (let n = 0; n < SHOW; n++) {
      const k = 1.5 + (n + t) * 0.85;
      if (k > last - 0.8) break;
      while (i < l.length - 2 && done + Math.hypot(l[i + 1].x - l[i].x, l[i + 1].z - l[i].z) < k) {
        done += Math.hypot(l[i + 1].x - l[i].x, l[i + 1].z - l[i].z);
        i++;
      }
      const L = Math.hypot(l[i + 1].x - l[i].x, l[i + 1].z - l[i].z) || 1,
        ux = (l[i + 1].x - l[i].x) / L,
        uz = (l[i + 1].z - l[i].z) / L,
        px = l[i].x + ux * (k - done),
        pz = l[i].z + uz * (k - done),
        y = heightAt(px, pz) + 0.05;
      // drawn flat on the screen, since the slant of the ground makes an arrowhead hard to read
      g.pipe.toScreen({ x: px, y, z: pz } as never, q);
      const X = q.x,
        Y = q.y;
      g.pipe.toScreen({ x: px + ux * 0.3, y, z: pz + uz * 0.3 } as never, q);
      x.save();
      x.globalAlpha = Math.sin(((n + t) / SHOW) * Math.PI) * 0.95;
      x.translate(X, Y);
      x.rotate(Math.atan2(q.y - Y, q.x - X));
      x.beginPath();
      for (const [a, b] of [
        [0.5, 0],
        [-0.12, 0.52],
        [-0.46, 0.52],
        [0.12, 0],
        [-0.46, -0.52],
        [-0.12, -0.52],
      ])
        x.lineTo(a * S, b * S);
      x.closePath();
      x.fillStyle = '#ffd86a';
      x.strokeStyle = '#1a120a';
      x.lineWidth = 3;
      x.stroke();
      x.fill();
      x.restore();
    }
    x.globalAlpha = 1;
  }
  /** Draw the ground and the houses once. */
  private bake() {
    const n = Math.ceil(VIEW * 2 * PX),
      c = (this.base = document.createElement('canvas')),
      x = ((c.width = c.height = n), c.getContext('2d')!),
      to = (px: number, pz: number): [number, number] => [((px - pz) * K + VIEW) * PX, ((px + pz) * K + VIEW) * PX];
    x.fillStyle = '#2b3a33';
    x.fillRect(0, 0, n, n);
    const im = x.getImageData(0, 0, n, n),
      d = im.data,
      lawns = this.g.map.lawns;
    for (let j = 0, o = 0; j < n; j++)
      for (let i = 0; i < n; i++, o += 4) {
        const u = i / PX - VIEW,
          v = j / PX - VIEW,
          wx = (u + v) * K,
          wz = (v - u) * K,
          r = Math.hypot(wx, wz);
        if (edgeAt(wx, wz) > 0.4) continue;
        const col =
          waterDepth(wx, wz) > 0.06
            ? [70, 128, 158]
            : r < 3
              ? [96, 168, 176]
              : lawns.some(([a, b, q, k]) => k === 1 && Math.hypot(wx - a, wz - b) < q)
                ? [70, 104, 66]
                : r < 6.9
                  ? [172, 158, 136]
                  : [138, 130, 126];
        d[o] = col[0];
        d[o + 1] = col[1];
        d[o + 2] = col[2];
      }
    x.putImageData(im, 0, 0);
    // streets are lighter than the rest
    x.strokeStyle = '#b8a98e';
    x.lineWidth = 1.9 * PX;
    x.lineCap = 'round';
    for (const p of PATHS)
      for (const j of p.to) {
        x.beginPath();
        x.moveTo(...to(p.x, p.z));
        x.lineTo(...to(PATHS[j].x, PATHS[j].z));
        x.stroke();
      }
    for (const h of this.g.map.houses) {
      const [a, b] = to(h.x, h.z);
      x.save();
      x.translate(a, b);
      x.rotate(Math.PI / 4 - h.ry);
      x.fillStyle = '#14101a';
      x.fillRect((-h.w / 2 - 0.25) * PX, (-h.d / 2 - 0.25) * PX, (h.w + 0.5) * PX, (h.d + 0.5) * PX);
      x.fillStyle = h.roof;
      x.fillRect((-h.w / 2) * PX, (-h.d / 2) * PX, h.w * PX, h.d * PX);
      x.fillStyle = '#00000038';
      x.fillRect((-h.w / 2) * PX, 0, h.w * PX, (h.d / 2) * PX);
      x.restore();
    }
  }
  private chart(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, big: boolean) {
    if (!this.base) this.bake();
    const g = this.g,
      s = r / VIEW,
      to = (px: number, pz: number): [number, number] => [(px - pz) * K * s, (px + pz) * K * s],
      beat = Math.abs(Math.sin(performance.now() / 320));
    x.save();
    x.translate(cx, cy);
    x.save();
    x.beginPath();
    x.arc(0, 0, r, 0, 7);
    x.clip();
    x.drawImage(this.base!, -r, -r, r * 2, r * 2);
    x.strokeStyle = '#ffd86a';
    x.lineWidth = big ? 4 : 2.5;
    x.lineJoin = 'round';
    x.setLineDash(big ? [9, 7] : [5, 4]);
    x.lineDashOffset = -performance.now() / 60;
    x.beginPath();
    this.line.forEach((p, i) => x.lineTo(...(i ? to(p.x, p.z) : to(g.me.pos.x, g.me.pos.z))));
    x.stroke();
    x.setLineDash([]);
    x.restore();
    const goal = this.goal.id,
      size = big ? 14 : r < 55 ? 5.5 : 7.5;
    for (const q of [...SPOTS].sort((a, b) => +(a.id === goal) - +(b.id === goal))) {
      let [a, b] = to(at(q).x, at(q).z);
      const l = Math.hypot(a, b);
      if (l > r - size) [a, b] = [(a * (r - size)) / l, (b * (r - size)) / l];
      x.globalAlpha = uselessFor(g.save.cls, q.id) ? 0.5 : 1;
      this.badge(x, q, a, b, size + (q.id === goal ? 1 + beat * 2 : 0), q.id === goal);
      x.globalAlpha = 1;
      if (this.list.some((e) => e.id === q.id && e.id !== 'portal')) {
        x.fillStyle = '#08070b';
        x.beginPath();
        x.arc(a + size * 0.8, b - size * 0.8, size * 0.42 + 1.4, 0, 7);
        x.fill();
        x.fillStyle = '#ffd86a';
        x.beginPath();
        x.arc(a + size * 0.8, b - size * 0.8, size * 0.42, 0, 7);
        x.fill();
      }
    }
    for (const h of g.heroes.values()) {
      if (h === g.me) continue;
      x.fillStyle = '#8af06a';
      x.beginPath();
      x.arc(...to(h.pos.x, h.pos.z), big ? 6 : 4, 0, 7);
      x.fill();
    }
    x.save();
    x.translate(...to(g.me.pos.x, g.me.pos.z));
    x.rotate(Math.PI * 0.75 - g.me.face);
    for (const [col, m] of [
      ['#0a0a0e', big ? 12 : 8],
      ['#ffffff', big ? 8.5 : 5.4],
    ] as const) {
      x.fillStyle = col;
      x.beginPath();
      x.moveTo(m * 1.2, 0);
      x.lineTo(-m, m * 0.85);
      x.lineTo(-m, -m * 0.85);
      x.fill();
    }
    x.restore();
    for (const [col, lw] of [
      ['#08070b', 6],
      ['#6a6070', 2],
    ] as const) {
      x.strokeStyle = col;
      x.lineWidth = lw;
      x.beginPath();
      x.arc(0, 0, r, 0, 7);
      x.stroke();
    }
    x.restore();
  }
}
