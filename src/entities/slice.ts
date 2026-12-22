import * as THREE from 'three';

export interface Soup {
  p: number[];
  n: number[];
  c: number[];
}
/** Slice a convex triangle soup by a plane. Both halves get a flat cap so the cut face is visible. */
export function slice(s: Soup, N: THREE.Vector3, d: number): [Soup, Soup] {
  const A: Soup = { p: [], n: [], c: [] },
    B: Soup = { p: [], n: [], c: [] },
    rim: THREE.Vector3[] = [];
  const v = (i: number) => ({
    p: new THREE.Vector3(s.p[i * 3], s.p[i * 3 + 1], s.p[i * 3 + 2]),
    n: new THREE.Vector3(s.n[i * 3], s.n[i * 3 + 1], s.n[i * 3 + 2]),
    c: s.c[i],
  });
  type Vt = ReturnType<typeof v>;
  const push = (o: Soup, a: Vt, b: Vt, c: Vt) => {
    for (const q of [a, b, c]) {
      o.p.push(q.p.x, q.p.y, q.p.z);
      o.n.push(q.n.x, q.n.y, q.n.z);
      o.c.push(q.c);
    }
  };
  const cut = (a: Vt, b: Vt, da: number, db: number): Vt => {
    const t = da / (da - db);
    const q = { p: a.p.clone().lerp(b.p, t), n: a.n.clone().lerp(b.n, t), c: a.c };
    rim.push(q.p);
    return q;
  };
  for (let i = 0; i < s.c.length; i += 3) {
    const t = [v(i), v(i + 1), v(i + 2)],
      k = t.map((q) => q.p.dot(N) - d);
    const pos = k.filter((x) => x >= 0).length;
    if (pos === 3) push(A, t[0], t[1], t[2]);
    else if (pos === 0) push(B, t[0], t[1], t[2]);
    else {
      let j = 0;
      while (k[j] >= 0 !== (pos === 1)) j++;
      const a = t[j],
        b = t[(j + 1) % 3],
        c = t[(j + 2) % 3],
        ab = cut(a, b, k[j], k[(j + 1) % 3]),
        ac = cut(a, c, k[j], k[(j + 2) % 3]);
      const [one, two] = pos === 1 ? [A, B] : [B, A];
      push(one, a, ab, ac);
      push(two, ab, b, c);
      push(two, ab, c, ac);
    }
  }
  if (rim.length > 2) {
    const m = rim.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(rim.length);
    const U = new THREE.Vector3(Math.abs(N.y) > 0.9 ? 1 : 0, Math.abs(N.y) > 0.9 ? 0 : 1, 0).cross(N).normalize(),
      W = new THREE.Vector3().crossVectors(N, U);
    const an = (q: THREE.Vector3) =>
      Math.atan2((q.x - m.x) * W.x + (q.y - m.y) * W.y + (q.z - m.z) * W.z, (q.x - m.x) * U.x + (q.y - m.y) * U.y + (q.z - m.z) * U.z);
    const r = rim.map((p) => ({ p, a: an(p) })).sort((a, b) => a.a - b.a);
    const up = N.clone(),
      dn = N.clone().negate();
    for (let i = 0; i < r.length; i++) {
      const a = r[i].p,
        b = r[(i + 1) % r.length].p;
      push(A, { p: m, n: dn, c: 1 }, { p: a, n: dn, c: 1 }, { p: b, n: dn, c: 1 });
      push(B, { p: m, n: up, c: 1 }, { p: b, n: up, c: 1 }, { p: a, n: up, c: 1 });
    }
  }
  return [A, B];
}
/** Recentre on the centroid so the piece tumbles around its own middle. */
export function toGeometry(s: Soup) {
  const c = new THREE.Vector3(),
    n = s.c.length;
  for (let i = 0; i < n; i++) c.add(new THREE.Vector3(s.p[i * 3], s.p[i * 3 + 1], s.p[i * 3 + 2]));
  c.divideScalar(Math.max(1, n));
  const g = new THREE.BufferGeometry(),
    p = new Float32Array(s.p);
  for (let i = 0; i < n; i++) {
    p[i * 3] -= c.x;
    p[i * 3 + 1] -= c.y;
    p[i * 3 + 2] -= c.z;
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(s.n, 3));
  g.setAttribute('aCut', new THREE.Float32BufferAttribute(s.c, 1));
  return { g, c };
}
