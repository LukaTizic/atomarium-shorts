// Deterministic nucleus layouts: balls packed into a rough sphere by simple relaxation.
// Same seed -> same layout on every frame and every machine (no randomness at render time).
export type Vec3 = [number, number, number];
export type Nucleon = {p: Vec3; proton: boolean};

export const NUCLEON_R = 0.42;

export const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: Vec3): Vec3 => mul(a, 1 / (len(a) || 1));
export const v3 = {sub, add, mul, len, norm};

/** Push overlapping balls apart while pulling everything gently to the centre. */
export const relax = (pts: Vec3[], iters = 400, pull = 0.015, r = NUCLEON_R): Vec3[] => {
  const p = pts.map((q) => [...q] as Vec3);
  const d2 = 2 * r * 0.98;
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < p.length; i++) {
      for (let j = i + 1; j < p.length; j++) {
        const d = sub(p[j], p[i]);
        const l = len(d) || 1e-6;
        if (l < d2) {
          const push = mul(d, ((d2 - l) / l) * 0.5);
          p[i] = sub(p[i], push);
          p[j] = add(p[j], push);
        }
      }
    }
    const c = mul(p.reduce((s, q) => add(s, q), [0, 0, 0] as Vec3), 1 / p.length);
    for (let i = 0; i < p.length; i++) p[i] = sub(p[i], add(c, mul(sub(p[i], c), pull)));
  }
  const c = mul(p.reduce((s, q) => add(s, q), [0, 0, 0] as Vec3), 1 / p.length);
  return p.map((q) => sub(q, c));
};

/** A packed nucleus with nP protons and nN neutrons, mixed evenly. */
export const buildNucleus = (nP: number, nN: number, seed: number): Nucleon[] => {
  const rnd = mulberry32(seed);
  const n = nP + nN;
  const R = NUCLEON_R * Math.cbrt(n) * 1.2;
  const pts: Vec3[] = [];
  while (pts.length < n) {
    const q: Vec3 = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1];
    if (len(q) <= 1) pts.push(mul(q, R));
  }
  const packed = relax(pts);
  const types = Array.from({length: n}, (_, i) => i < nP);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [types[i], types[j]] = [types[j], types[i]];
  }
  return packed.map((p, i) => ({p, proton: types[i]}));
};

/** Distance along `dir` at which nucleus b (moved by dir*t) just touches nucleus a. */
export const contactDistance = (a: Nucleon[], b: Nucleon[], dir: Vec3): number => {
  let lo = 0;
  let hi = 20;
  const touching = (t: number) =>
    a.some((x) => b.some((y) => len(sub(add(y.p, mul(dir, t)), x.p)) < 2 * NUCLEON_R * 0.97));
  for (let k = 0; k < 40; k++) {
    const mid = (lo + hi) / 2;
    if (touching(mid)) lo = mid;
    else hi = mid;
  }
  return hi;
};

/** Rotation: tilt about X, then spin about Y. */
export const rotate = (p: Vec3, spin: number, tilt: number): Vec3 => {
  const [x, y, z] = p;
  const x1 = x * Math.cos(spin) + z * Math.sin(spin);
  const z1 = -x * Math.sin(spin) + z * Math.cos(spin);
  const y2 = y * Math.cos(tilt) - z1 * Math.sin(tilt);
  const z2 = y * Math.sin(tilt) + z1 * Math.cos(tilt);
  return [x1, y2, z2];
};

export const unrotate = (p: Vec3, spin: number, tilt: number): Vec3 => {
  const [x, y2, z2] = p;
  const y = y2 * Math.cos(tilt) + z2 * Math.sin(tilt);
  const z1 = -y2 * Math.sin(tilt) + z2 * Math.cos(tilt);
  const x0 = x * Math.cos(spin) - z1 * Math.sin(spin);
  const z0 = x * Math.sin(spin) + z1 * Math.cos(spin);
  return [x0, y, z0];
};
