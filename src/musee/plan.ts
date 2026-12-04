import type { Slug } from '../data/games';

/**
 * The visit, as numbers only (no three.js here, so the page can use it before the 3D loads).
 * The museum runs along -Z. Door i stands at z = -i * L and opens onto world i.
 * Each world is L metres deep; the camera follows key points, and stops at some of them.
 */

export const MUSEUM: Slug[] = ['hello-garden', 'eco', 'hors-antenne'];
export const L = 48;
export const DOORS = MUSEUM.map((_, i) => -i * L);

export type V3 = [number, number, number];
export interface Key {
  /** where the camera is */
  p: V3;
  /** where it looks */
  a: V3;
}

/** The hall before the first door: the closed mark first, then through it. */
const HALL: Key[] = [
  { p: [0, 1.6, 11], a: [0, 2.6, 0] },
  { p: [0, 1.7, 3.5], a: [0, 1.7, -10] },
];

/** One world, in its own coordinates (z = 0 is the door you came in by). */
const WORLD: Key[] = [
  { p: [0, 1.7, -3.5], a: [0, 1.7, -14] },
  { p: [-1.5, 2.4, -9], a: [1, 1.4, -20] }, // stop: the title
  { p: [2.5, 2.8, -18], a: [-1, 1.2, -27] }, // stop: the label (cartel)
  { p: [-2, 2.2, -28], a: [1, 1.6, -38] }, // stop: play
  { p: [0, 1.8, -38], a: [0, 1.8, -48] },
  { p: [0, 1.7, -44.5], a: [0, 1.7, -56] }, // just before the next door
];

export type StopKind = 'hall' | 'title' | 'info' | 'play';
export interface Stop {
  kind: StopKind;
  slug?: Slug;
  world: number; // -1 for the hall
  key: number;
}

export const KEYS: Key[] = [...HALL];
export const STOPS: Stop[] = [{ kind: 'hall', world: -1, key: 0 }];

MUSEUM.forEach((slug, i) => {
  const z0 = -i * L;
  const base = KEYS.length;
  const last = i === MUSEUM.length - 1;
  (last ? WORLD.slice(0, 5) : WORLD).forEach((k) => KEYS.push({ p: [k.p[0], k.p[1], k.p[2] + z0], a: [k.a[0], k.a[1], k.a[2] + z0] }));
  STOPS.push({ kind: 'title', slug, world: i, key: base + 1 }, { kind: 'info', slug, world: i, key: base + 2 }, { kind: 'play', slug, world: i, key: base + 3 });
});

const N = KEYS.length - 1;
/** Curve parameter (0..1) of each stop. */
export const STOP_T = STOPS.map((s) => s.key / N);

/**
 * Scroll budget: the camera rests at each stop (DWELL) and travels between them (TRAVEL per key).
 * The visitor reads while it rests, and moves while it travels.
 */
const DWELL = 1;
const TRAVEL = 0.45;

interface Seg {
  p0: number;
  p1: number;
  t0: number;
  t1: number;
  stop: number; // index of the stop for a rest, -1 for a travel
}

const SEGS: Seg[] = (() => {
  const raw: Omit<Seg, 'p0' | 'p1'>[] = [];
  let prev = 0;
  STOPS.forEach((s, j) => {
    if (s.key > prev) raw.push({ t0: prev / N, t1: s.key / N, stop: -1 });
    raw.push({ t0: s.key / N, t1: s.key / N, stop: j });
    prev = s.key;
  });
  if (prev < N) raw.push({ t0: prev / N, t1: 1, stop: -1 });
  const w = raw.map((r) => (r.stop >= 0 ? DWELL : (r.t1 - r.t0) * N * TRAVEL));
  const total = w.reduce((a, b) => a + b, 0);
  let acc = 0;
  return raw.map((r, i) => {
    const p0 = acc / total;
    acc += w[i];
    return { ...r, p0, p1: acc / total };
  });
})();

/** Total scroll weight: about one screen of scroll per unit. */
export const WEIGHT = SEGS.length ? SEGS.reduce((s, g) => s + (g.stop >= 0 ? DWELL : (g.t1 - g.t0) * N * TRAVEL), 0) : 1;

const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * Where the visit is for a scroll progress p (0..1):
 * t: camera curve parameter; stop: the stop whose text shows (-1: none, mid-travel);
 * near: the closest stop (used to cut between stops when motion is reduced).
 */
export function locate(p: number): { t: number; stop: number; near: number } {
  const i = Math.max(
    0,
    SEGS.findIndex((s) => p <= s.p1),
  );
  const s = SEGS[i] ?? SEGS[SEGS.length - 1];
  if (s.stop >= 0) return { t: s.t0, stop: s.stop, near: s.stop };
  const f = s.p1 > s.p0 ? (p - s.p0) / (s.p1 - s.p0) : 1;
  const prev = SEGS[i - 1]?.stop ?? -1;
  const next = SEGS[i + 1]?.stop ?? -1;
  const stop = f < 0.12 ? prev : f > 0.88 ? next : -1;
  const near = f < 0.5 && prev >= 0 ? prev : next >= 0 ? next : prev;
  return { t: s.t0 + (s.t1 - s.t0) * smooth(f), stop, near: Math.max(0, near) };
}
