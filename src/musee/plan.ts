import type { Slug } from '../data/games';

/**
 * The visit, as numbers only (no three.js here, so the page can use it before the 3D loads).
 * The museum runs along -Z. Door i stands at z = -i * L and opens onto world i.
 * The camera glides along key points at a steady pace; the scroll is the only engine.
 */

export const MUSEUM: Slug[] = ['hors-antenne', 'feel', 'color-gap'];

/** The real scenes, baked in Blender (tools/musee/). A world without one keeps its placeholder. */
export const SCENES: Partial<Record<Slug, string>> = {
  'hors-antenne': 'musee/hors-antenne.glb',
};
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
  { p: [0, 1.7, -3.5], a: [0, 2.2, -15] }, // the title ahead
  { p: [-1.2, 2.0, -9], a: [1.5, 1.8, -22] }, // under it, turning to the label
  { p: [0.6, 1.7, -17], a: [3.4, 1.6, -24] }, // the label (cartel) on the right
  { p: [-0.5, 1.8, -26], a: [-3.2, 2.2, -34] }, // the line on the left
  { p: [0, 1.8, -36], a: [0, 1.8, -48] },
  { p: [0, 1.7, -44.5], a: [0, 1.7, -56] }, // just before the next door
];

export const KEYS: Key[] = [...HALL];
MUSEUM.forEach((_, i) => {
  const z0 = -i * L;
  const last = i === MUSEUM.length - 1;
  (last ? WORLD.slice(0, 5) : WORLD).forEach((k) => KEYS.push({ p: [k.p[0], k.p[1], k.p[2] + z0], a: [k.a[0], k.a[1], k.a[2] + z0] }));
});

/** Length of the walk (the polyline through the keys; the curve is a little longer). */
export const PATH_LENGTH = KEYS.slice(1).reduce((s, k, i) => {
  const [x, y, z] = KEYS[i].p;
  return s + Math.hypot(k.p[0] - x, k.p[1] - y, k.p[2] - z);
}, 0);

/** Scroll per metre walked: the higher, the slower the visit. */
export const SVH_PER_METRE = 8.5;

/** 0 = the hall, i + 1 = world i. */
export function zoneOf(z: number): number {
  return z > 0 ? 0 : Math.min(MUSEUM.length, Math.floor(-z / L) + 1);
}

/** Text that floats in the worlds: anchored at a point, `width` metres wide. */
export type PanelKind = 'hall' | 'title' | 'cartel' | 'line';
export interface Panel {
  kind: PanelKind;
  zone: number;
  slug?: Slug;
  at: V3;
  width: number;
  /** distance (m) under which it has faded out: big words leave early, the label stays close */
  near: number;
}

export const PANELS: Panel[] = [
  { kind: 'hall', zone: 0, at: [0, 5.7, 0.3], width: 8, near: 3 },
  ...MUSEUM.flatMap((slug, i): Panel[] => {
    const z0 = -i * L;
    return [
      { kind: 'title', zone: i + 1, slug, at: [0, 3.3, z0 - 15], width: 7.5, near: 4 },
      { kind: 'cartel', zone: i + 1, slug, at: [3.4, 1.7, z0 - 23], width: 1.7, near: 1.2 },
      { kind: 'line', zone: i + 1, slug, at: [-3.2, 2.3, z0 - 33], width: 4.4, near: 2 },
    ];
  }),
];
