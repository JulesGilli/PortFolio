import type { Slug } from '../data/games';
import paths from './paths.json';

/**
 * The visit, as numbers only (no three.js here, so the page can use it before the 3D loads).
 * The museum runs along -Z. Door i stands at z = -i * L and opens onto world i.
 * The camera glides along key points at a steady pace; the scroll is the only engine.
 */

export const MUSEUM: Slug[] = ['hors-antenne', 'feel', 'color-gap'];

/**
 * The real scenes: Gaussian splats captured in the games themselves (tools/musee/splat_*.py, docs/musee-scenes.md).
 * A world without one keeps its placeholder; a .glb (baked in Blender) works too.
 */
export const SCENES: Partial<Record<Slug, string>> = {
  // the night parking of Canal Est, in the light of the trailer, up to the memorial at the sealed door
  'hors-antenne': 'musee/hors-antenne.sog',
  // from the camp's beach toward the island's heart, the mountain and its rings ahead
  feel: 'musee/feel.sog',
  // the game's white setting, composed for the walk; the site makes one colour live at a time
  'color-gap': 'musee/color-gap.sog',
};

/**
 * The same worlds, light: 400 000 splats each (about 5.5 MB instead of 11 to 27). Every visitor gets them first, a
 * phone keeps them; a computer whose graphics card proves fast moves on to the full ones (engine.ts, adapt).
 */
export const LIGHT_SCENES: Partial<Record<Slug, string>> = {
  'hors-antenne': 'musee/hors-antenne-mobile.sog',
  feel: 'musee/feel-mobile.sog',
  'color-gap': 'musee/color-gap-mobile.sog',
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

/**
 * Each world's walk and text anchors live in paths.json, in Blender coordinates
 * [x, distance from the door, height], shared with the Blender scripts that build the scenes.
 */
type BV3 = [number, number, number];
interface WorldPath {
  keys: [BV3, BV3][];
  panels: { title: BV3; cartel: BV3; line: BV3 };
  /** how much higher the ground is at the way out than at the door (a world captured on a slope) */
  rise?: number;
}
const PATHS = paths as unknown as Record<string, WorldPath>;
const pathOf = (slug: Slug): WorldPath => PATHS[slug] ?? PATHS.default;

/** The height of each world's door, and so of its floor: the rises of the worlds before it, added up. */
export const BASE = MUSEUM.map((_, i) => MUSEUM.slice(0, i).reduce((h, slug) => h + (pathOf(slug).rise ?? 0), 0));

/** Blender [x, forward, up] in world i -> three.js [x, up, -forward] in the museum. */
const toThree = ([x, f, h]: BV3, i: number): V3 => [x, h + BASE[i], -f - i * L];

export const KEYS: Key[] = [...HALL];
MUSEUM.forEach((slug, i) => {
  const last = i === MUSEUM.length - 1;
  const keys = pathOf(slug).keys;
  (last ? keys.slice(0, 5) : keys).forEach(([p, a]) => KEYS.push({ p: toThree(p, i), a: toThree(a, i) }));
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
    const at = pathOf(slug).panels;
    return [
      { kind: 'title', zone: i + 1, slug, at: toThree(at.title, i), width: 7.5, near: 4 },
      { kind: 'cartel', zone: i + 1, slug, at: toThree(at.cartel, i), width: 1.7, near: 1.2 },
      { kind: 'line', zone: i + 1, slug, at: toThree(at.line, i), width: 4.4, near: 2 },
    ];
  }),
];
