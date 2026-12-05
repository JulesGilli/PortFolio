import * as THREE from 'three';
import { L } from './plan';
import PATHS from './paths.json';
import type { Slug } from '../data/games';

/**
 * Placeholder worlds ("blocs gris"), each in its game's inks, until the real scenes from
 * Blender arrive. Built from primitives so the visit can be tested end to end now.
 */

export interface Built {
  group: THREE.Group;
  update?: (time: number) => void;
  /** live parts that stay over the baked scene once it loads (a night sky), and what moves them */
  sky?: THREE.Object3D[];
  skyUpdate?: (time: number) => void;
  /** the live parts stay over a world captured as a splat too (Color GAP's colours; not a placeholder's night sky) */
  overSplat?: boolean;
}

/** Light and air of a zone (the hall, then each world). */
export interface Ambience {
  bg: string;
  /** a panorama of the game's own sky (equirectangular), drawn behind a world captured as a splat */
  skyMap?: string;
  /** the same, smaller, for phones (when skyMap is too big for them) */
  skyMapLight?: string;
  sky: string;
  ground: string;
  hemi: number;
  sun: number;
  near: number;
  far: number;
  /** an open landscape: its way out is a frame standing in it, not a wall (see buildPortal) */
  outdoor?: boolean;
}

export const HALL_AMBIENCE: Ambience = { bg: '#F2EFE6', sky: '#ffffff', ground: '#d8d2c4', hemi: 2.4, sun: 1.0, near: 12, far: 75 };

export const AMBIENCE: Record<string, Ambience> = {
  'hello-garden': { bg: '#EAF2D7', sky: '#ffffff', ground: '#C5D2AC', hemi: 2.2, sun: 1.4, near: 8, far: 62 },
  eco: { bg: '#0B1020', sky: '#5CC8FF', ground: '#0B1020', hemi: 0.8, sun: 0.25, near: 4, far: 42 },
  'hors-antenne': { bg: '#0C111C', skyMap: 'musee/hors-antenne-sky.jpg', skyMapLight: 'musee/hors-antenne-sky-mobile.jpg', sky: '#93A096', ground: '#1A201C', hemi: 1.1, sun: 0, near: 14, far: 80, outdoor: true },
  feel: { bg: '#3A3C7E', skyMap: 'musee/feel-sky.jpg', skyMapLight: 'musee/feel-sky-mobile.jpg', sky: '#FFD9A8', ground: '#8A6A4A', hemi: 1.6, sun: 0.9, near: 120, far: 600, outdoor: true },
  'color-gap': { bg: '#8CC8EC', skyMap: 'musee/color-gap-sky.jpg', skyMapLight: 'musee/color-gap-sky-mobile.jpg', sky: '#ffffff', ground: '#C9C4B6', hemi: 2.4, sun: 1.2, near: 30, far: 120, outdoor: true },
};

/* ---------- small helpers ---------- */

const mats = new Map<string, THREE.Material>();
function mat(color: string, opts: { emissive?: number; opacity?: number } = {}) {
  const key = `${color}|${opts.emissive ?? 0}|${opts.opacity ?? 1}`;
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial({
      color,
      emissive: opts.emissive ? color : '#000000',
      emissiveIntensity: opts.emissive ?? 0,
      transparent: opts.opacity !== undefined && opts.opacity < 1,
      opacity: opts.opacity ?? 1,
      depthWrite: !(opts.opacity !== undefined && opts.opacity < 1),
    });
    mats.set(key, m);
  }
  return m;
}

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  return mesh;
}

function floor(width: number, depth: number, color: string, z0 = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat(color));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0, z0 - depth / 2);
  return mesh;
}

/** Seeded random, so a world looks the same on every visit. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- the door: Jules's mark, cut out of a wall, in two leaves ---------- */

const S = 0.12; // the mark's 30-unit grid -> a door 3.6 m high
const toV = ([x, y]: [number, number]) => new THREE.Vector2((x - 15) * S, (30 - y) * S);
function shape(pts: [number, number][], holes: [number, number][][] = []) {
  const s = new THREE.Shape(pts.map(toV));
  holes.forEach((h) => s.holes.push(new THREE.Path(h.map(toV))));
  return s;
}

const CROSS: [number, number][] = [
  [10, 0], [20, 0], [20, 10], [30, 10], [30, 20], [20, 20], [20, 30], [10, 30], [10, 20], [0, 20], [0, 10], [10, 10],
];
const LEFT: [number, number][] = [[10, 0], [15, 0], [15, 30], [10, 30], [10, 20], [0, 20], [0, 10], [10, 10]];
const LEFT_HOLES: [number, number][][] = [
  [[3, 15], [6.5, 12], [6.5, 18]],
  [[14.9, 3.2], [12, 6.5], [14.9, 6.5]],
  [[14.9, 26.8], [12, 23.5], [14.9, 23.5]],
];
const mirror = (pts: [number, number][]) => pts.map(([x, y]) => [30 - x, y] as [number, number]).reverse();

export interface Door extends Built {
  setOpen: (open: number) => void;
  /** the pane in the mark: the next world's sky, and the stencil its scene is drawn through */
  glass: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
}

/** The stencil value a door's pane writes: the next world draws only there, a splat world around it elsewhere. */
export const PORTAL_STENCIL = 1;

/**
 * The pane that fills the mark, drawn before anything else: the next world's sky seen through it (its
 * panorama, looked up by the direction of the eye, or its air's colour), and the stencil its scene keeps to.
 */
function glassPane() {
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: null as THREE.Texture | null }, color: { value: new THREE.Color('#000000') } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform vec3 color;
      uniform bool hasMap;
      varying vec3 vWorld;
      void main() {
        vec3 d = normalize(vWorld - cameraPosition);
        // the same lookup as an equirectangular scene.background
        vec2 uv = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
        gl_FragColor = vec4(hasMap ? texture2D(map, uv).rgb : color, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: PORTAL_STENCIL,
    stencilFunc: THREE.AlwaysStencilFunc,
    stencilZPass: THREE.ReplaceStencilOp,
  });
  material.uniforms.hasMap = { value: false };
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape(CROSS)), material);
  glass.renderOrder = -10;
  return glass;
}

/** Show the next world's sky in a door's pane: its panorama once loaded, its air's colour until then. */
export function paintGlass(door: Door, color: string, map: THREE.Texture | null) {
  const u = door.glass.material.uniforms;
  u.color.value.set(color);
  u.map.value = map;
  u.hasMap.value = !!map;
}

/** size: half width and height of the wall around the door. The hall's fills the view; between indoor
 * worlds, a smaller wall closes the way. */
export function buildDoor(wall: string, leaf: string, size: { w: number; h: number } = { w: 70, h: 45 }): Door {
  const group = new THREE.Group();

  const outer = new THREE.Shape([new THREE.Vector2(-size.w, -1), new THREE.Vector2(size.w, -1), new THREE.Vector2(size.w, size.h), new THREE.Vector2(-size.w, size.h)]);
  outer.holes.push(new THREE.Path(CROSS.map(toV)));
  const wallMesh = new THREE.Mesh(new THREE.ShapeGeometry(outer), new THREE.MeshLambertMaterial({ color: wall, side: THREE.DoubleSide }));
  group.add(wallMesh);
  const glass = glassPane();
  group.add(glass);

  const leafMat = new THREE.MeshLambertMaterial({ color: leaf });
  const extrude = { depth: 0.12, bevelEnabled: false };
  const left = new THREE.Mesh(new THREE.ExtrudeGeometry(shape(LEFT, LEFT_HOLES), extrude), leafMat);
  const right = new THREE.Mesh(new THREE.ExtrudeGeometry(shape(mirror(LEFT), LEFT_HOLES.map(mirror)), extrude), leafMat);
  left.position.z = right.position.z = 0.02;
  group.add(left, right);

  return {
    group,
    glass,
    setOpen(open) {
      left.position.x = -open * 1.9;
      right.position.x = open * 1.9;
    },
  };
}

/**
 * The way out of an open landscape: the mark as a frame standing in it, its pane opening onto the next
 * world. The landscape goes on around the frame, behind it too.
 */
export function buildPortal(frame: string): Door {
  const group = new THREE.Group();
  const b = 1.6; // frame width, in grid units (0.19 m)
  const outer: [number, number][] = [
    [10 - b, -b], [20 + b, -b], [20 + b, 10 - b], [30 + b, 10 - b], [30 + b, 20 + b], [20 + b, 20 + b],
    [20 + b, 30 + b], [10 - b, 30 + b], [10 - b, 20 + b], [-b, 20 + b], [-b, 10 - b], [10 - b, 10 - b],
  ];
  const frameMesh = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape(outer, [CROSS]), { depth: 0.36, bevelEnabled: false }),
    // a flat ink, like the mark on the page: the same from any world's light
    new THREE.MeshBasicMaterial({ color: frame }),
  );
  frameMesh.position.z = -0.18;
  group.add(frameMesh);
  const glass = glassPane();
  group.add(glass);
  return {
    group,
    glass,
    setOpen: () => {
      /* nothing slides: the pane is always open */
    },
  };
}

/** Draw a world only through its door's pane (on), or everywhere again (off). */
export function throughPortal(root: THREE.Object3D, on: boolean) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!m) return;
    (Array.isArray(m) ? m : [m]).forEach((x) => {
      x.stencilWrite = on;
      x.stencilRef = PORTAL_STENCIL;
      x.stencilFunc = THREE.EqualStencilFunc;
      x.stencilZPass = THREE.KeepStencilOp;
    });
  });
}

/* ---------- the hall ---------- */

export function buildHall(): Built {
  const group = new THREE.Group();
  const f = floor(40, 24, '#E4E0D4', 24);
  group.add(f);
  // a red line on the floor, straight to the door
  group.add(box(0.12, 0.01, 22, mat('#C8321F'), 0, 0.006, 11));
  return { group };
}

/* ---------- Hello, Garden: a garden on a path, turrets that run code, bugs marching ---------- */

function garden(): Built {
  const group = new THREE.Group();
  const r = rng(7);
  group.add(floor(46, L, '#C5D2AC'));

  const pathX = (z: number) => Math.sin(z * 0.13) * 1.4;
  for (let z = -1.5; z > -L + 1; z -= 1.25) group.add(box(1.1, 0.05, 1.1, mat('#F4F8EA'), pathX(z), 0.025, z));

  const greens = ['#7FA36B', '#5E8C5A', '#9DBF7A'];
  for (let i = 0; i < 46; i++) {
    const side = r() < 0.5 ? -1 : 1;
    const x = side * (3.6 + r() * 12);
    const z = -2 - r() * (L - 4);
    group.add(box(1.3, 0.45, 1.3, mat('#4B5A52'), x, 0.225, z));
    const rad = 0.45 + r() * 0.35;
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 0), mat(greens[i % 3]));
    bush.position.set(x, 0.45 + rad * 0.75, z);
    group.add(bush);
  }

  const heads: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) {
    const z = -5 - i * 6;
    const x = (i % 2 ? 1 : -1) * 2.6;
    group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.8, 8), mat('#1D2B2A')).translateX(x).translateY(0.4).translateZ(z));
    const head = new THREE.Group();
    head.add(box(0.7, 0.45, 0.7, mat('#0B6B74')), box(0.12, 0.12, 0.7, mat('#1D2B2A'), 0, 0.02, -0.5));
    head.position.set(x, 1.05, z);
    group.add(head);
    heads.push(head);
  }

  // code panels: the turrets run the C# you write
  const panel = (x: number, y: number, z: number, ry: number) => {
    const p = new THREE.Group();
    p.add(box(3.2, 2, 0.06, mat('#1D2B2A')));
    for (let j = 0; j < 8; j++) {
      const w = 0.5 + r() * 1.9;
      p.add(box(w, 0.07, 0.02, mat(j % 3 === 0 ? '#0B6B74' : '#C5D2AC', { emissive: 0.4 }), -1.4 + w / 2 + (j % 4 === 3 ? 0.3 : 0), 0.75 - j * 0.2, 0.04));
    }
    p.position.set(x, y, z);
    p.rotation.y = ry;
    group.add(p);
  };
  panel(-4.6, 1.9, -13, 0.5);
  panel(5.2, 2.1, -24, -0.6);
  panel(-6.5, 1.9, -41, 0.5);

  const bugs = Array.from({ length: 7 }, () => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat('#1D2B2A'));
    group.add(b);
    return b;
  });

  return {
    group,
    update(t) {
      heads.forEach((h, i) => (h.rotation.y = Math.sin(t * 0.7 + i) * 1.1));
      bugs.forEach((b, i) => {
        const z = -2 - ((t * 1.4 + i * 6.3) % (L - 5));
        b.position.set(pathX(z), 0.24 + Math.abs(Math.sin(t * 8 + i)) * 0.06, z);
      });
    },
  };
}

/* ---------- ECO: platforms in the dark, and echoes replaying the same moves ---------- */

function eco(): Built {
  const group = new THREE.Group();
  const r = rng(11);
  group.add(floor(46, L, '#111A30'));
  for (let z = -2; z > -L; z -= 4) group.add(box(46, 0.01, 0.05, mat('#2A3550'), 0, 0.01, z));

  for (let i = 0; i < 20; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (3 + r() * 7);
    const y = 0.6 + r() * 4.2;
    const z = -3 - i * 2.3;
    group.add(box(2.6, 0.35, 1.6, mat('#2A3550'), x, y, z));
    group.add(box(2.6, 0.04, 1.6, mat('#5CC8FF', { emissive: 0.5 }), x, y + 0.19, z));
  }

  // three trails of echoes: the same figure, fainter each time
  const ghosts: { m: THREE.Group; y: number; k: number }[] = [];
  [-10, -21, -31].forEach((z0, trail) => {
    for (let j = 0; j < 6; j++) {
      const g = new THREE.Group();
      const m = mat('#5CC8FF', { emissive: 0.7, opacity: 0.85 - j * 0.14 });
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.9, 8), m).translateY(0.45));
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), m).translateY(1.12));
      const x = (trail % 2 ? 1 : -1) * (0.6 + j * 0.75);
      g.position.set(x, 0, z0 - j * 0.5);
      group.add(g);
      ghosts.push({ m: g, y: 0, k: j + trail * 3 });
    }
  });

  // the loop: eight seconds, around and around
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.07, 8, 64), mat('#5CC8FF', { emissive: 1 }));
  ring.position.set(0, 3.4, -21);
  group.add(ring);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    group.add(box(0.08, 0.4, 0.08, mat('#DCE6F5', { emissive: 0.6 }), Math.cos(a) * 3, 3.4 + Math.sin(a) * 3, -21).rotateZ(a + Math.PI / 2));
  }

  for (let i = 0; i < 10; i++) {
    const x = (i % 2 ? 1 : -1) * (15 + r() * 6);
    group.add(box(0.15, 14, 0.15, mat('#5CC8FF', { emissive: 1, opacity: 0.35 }), x, 7, -3 - r() * (L - 6)));
  }

  return {
    group,
    update(t) {
      ring.rotation.z = t * 0.25;
      ghosts.forEach((g) => (g.m.position.y = Math.max(0, Math.sin(t * 2.2 - g.k * 0.45)) * 0.35));
    },
  };
}

/* ---------- Hors Antenne: a closed TV station, a corridor at night ---------- */

function station(last: boolean): Built {
  const group = new THREE.Group();
  const r = rng(23);
  const W = 7;
  const H = 3.2;
  group.add(floor(W, L, '#1E2621'));
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, L), mat('#0B0E0C'));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, H, -L / 2);
  group.add(ceiling);
  [-1, 1].forEach((side) => {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(L, H), mat('#2C352F'));
    wall.rotation.y = -side * (Math.PI / 2);
    wall.position.set(side * (W / 2), H / 2, -L / 2);
    group.add(wall);
    group.add(box(0.04, 0.9, L, mat('#27302A'), side * (W / 2 - 0.03), 0.45, -L / 2));
  });
  if (last) {
    group.add(box(W, H, 0.1, mat('#0F1411'), 0, H / 2, -L + 0.5));
    group.add(box(1.6, 0.4, 0.05, mat('#F0463A', { emissive: 0.9 }), 0, 2.5, -L + 0.58));
  }

  const tubes: THREE.Mesh[] = [];
  for (let z = -3; z > -L + 2; z -= 5) {
    const m = new THREE.MeshLambertMaterial({ color: '#D5DED6', emissive: '#D5DED6', emissiveIntensity: 1 });
    const tube = box(1.4, 0.05, 0.18, m, 0, H - 0.05, z);
    group.add(tube);
    tubes.push(tube);
  }

  for (let z = -6; z > -L + 4; z -= 9) {
    const side = (Math.round(-z / 9) % 2 ? 1 : -1) as 1 | -1;
    const door = box(0.1, 2.3, 1.1, mat('#0E120F'), side * (W / 2 - 0.05), 1.15, z);
    group.add(door);
    if (r() < 0.6) group.add(box(0.03, 0.12, 0.4, mat('#F0463A', { emissive: 0.8 }), side * (W / 2 - 0.08), 2.5, z));
  }

  const screens: THREE.MeshLambertMaterial[] = [];
  for (let i = 0; i < 6; i++) {
    const x = 2.4;
    const y = 0.35 + Math.floor(i / 2) * 0.6;
    const z = -22 - (i % 2) * 0.8;
    group.add(box(0.6, 0.55, 0.7, mat('#2A302B'), x, y, z));
    const sm = new THREE.MeshLambertMaterial({ color: '#93A096', emissive: '#93A096', emissiveIntensity: 0.8 });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.4), sm);
    screen.rotation.y = -Math.PI / 2;
    screen.position.set(x - 0.31, y, z);
    group.add(screen);
    screens.push(sm);
  }

  // a few tubes really light the corridor
  [-8, -20, -33, -43].forEach((z) => {
    const light = new THREE.PointLight('#D5DED6', 14, 11, 2);
    light.position.set(0, H - 0.3, z);
    group.add(light);
  });

  const rec = box(0.14, 0.14, 0.14, mat('#F0463A', { emissive: 1 }), -3.3, 2.6, -30);
  group.add(rec);

  return {
    group,
    update(t) {
      rec.visible = Math.floor(t * 1.25) % 2 === 0;
      const tick = Math.floor(t * 12);
      screens.forEach((m, i) => (m.emissiveIntensity = 0.4 + (((tick * 31 + i * 17) % 7) / 7) * 0.8));
      (tubes[2].material as THREE.MeshLambertMaterial).emissiveIntensity = (tick * 13) % 9 < 2 ? 0.05 : 1;
      (tubes[5].material as THREE.MeshLambertMaterial).emissiveIntensity = (tick * 7) % 11 < 1 ? 0.1 : 1;
    },
  };
}

/* ---------- Feel: a night plain under the sky of 1377, the astronomer's instruments and pages ---------- */

function night(): Built {
  const group = new THREE.Group();
  const r = rng(31);
  group.add(floor(70, L, '#141B5C'));

  // the sky: stars on a dome, a moon; out of the fog's reach
  const n = 700;
  const pts = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const az = r() * Math.PI * 2;
    const el = 0.08 + r() * 1.45;
    pts[i * 3] = Math.cos(az) * Math.cos(el) * 70;
    pts[i * 3 + 1] = Math.sin(el) * 70;
    pts[i * 3 + 2] = -L / 2 + Math.sin(az) * Math.cos(el) * 70;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#EFE6CF', size: 0.35, fog: false }));
  group.add(stars);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 16), new THREE.MeshBasicMaterial({ color: '#EFE6CF', fog: false }));
  moon.position.set(-26, 30, -L - 30);
  group.add(moon);

  // grass: low tufts everywhere
  for (let i = 0; i < 140; i++) {
    const x = (r() - 0.5) * 40;
    if (Math.abs(x) < 1.4) continue;
    group.add(box(0.08, 0.25 + r() * 0.35, 0.08, mat('#2B3378'), x, 0.2, -1 - r() * (L - 2)).rotateZ((r() - 0.5) * 0.5));
  }

  // standing stones along the way
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1;
    const h = 2.5 + r() * 2.5;
    group.add(box(0.7, h, 0.5, mat('#2B3378'), side * (5 + r() * 5), h / 2, -4 - i * 4.8));
  }

  // the armillary sphere: brass rings turning slowly
  const sphere = new THREE.Group();
  const brass = mat('#E9B44C', { emissive: 0.25 });
  [0, 1, 2, 3].forEach((k) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6 - k * 0.05, 0.035, 8, 64), brass);
    ring.rotation.set(k === 1 ? Math.PI / 2 : 0, k * 0.7, k === 3 ? 0.41 : 0);
    sphere.add(ring);
  });
  sphere.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), brass));
  sphere.position.set(-4.5, 3, -19);
  group.add(sphere, box(0.12, 1.4, 0.12, mat('#E9B44C'), -4.5, 0.7, -19));

  // the quadrant: a quarter circle on a post
  const quadrant = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.04, 6, 32, Math.PI / 2), brass);
  quadrant.position.set(4.6, 1.6, -30);
  quadrant.rotation.y = -0.6;
  group.add(quadrant, box(0.08, 1.6, 0.08, mat('#E9B44C'), 4.6, 0.8, -30));

  // the observatory, far off
  group.add(new THREE.Mesh(new THREE.CylinderGeometry(2, 2.3, 10, 16), mat('#1D2566')).translateX(12).translateY(5).translateZ(-40));
  group.add(new THREE.Mesh(new THREE.SphereGeometry(2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#2B3378')).translateX(12).translateY(10).translateZ(-40));

  // the astronomer's pages, adrift
  const pages: THREE.Mesh[] = [];
  for (let i = 0; i < 22; i++) {
    const page = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.58), new THREE.MeshLambertMaterial({ color: '#EFE6CF', emissive: '#EFE6CF', emissiveIntensity: 0.35, side: THREE.DoubleSide }));
    page.position.set((r() - 0.5) * 14, 1 + r() * 3.5, -3 - r() * (L - 8));
    page.rotation.set(r() * 3, r() * 3, r() * 3);
    group.add(page);
    pages.push(page);
  }

  // a shooting star now and then
  const meteor = box(0.05, 0.05, 3, new THREE.MeshBasicMaterial({ color: '#EFE6CF', fog: false }));
  group.add(meteor);

  const shootingStar = (t: number) => {
    const k = (t % 7) / 7;
    meteor.visible = k < 0.12;
    meteor.position.set(20 - k * 160, 34 - k * 60, -L - 10);
    meteor.lookAt(20 - (k + 0.01) * 160, 34 - (k + 0.01) * 60, -L - 10);
  };
  return {
    group,
    update(t) {
      sphere.rotation.y = t * 0.15;
      sphere.children[0].rotation.x = t * 0.1;
      pages.forEach((p, i) => {
        p.position.y += Math.sin(t * 0.6 + i) * 0.0015;
        p.rotation.y += 0.002 + (i % 3) * 0.001;
      });
      shootingStar(t);
    },
    sky: [stars, moon, meteor],
    skyUpdate: shootingStar,
  };
}

/* ---------- Color GAP: a white world where only one colour exists at a time ---------- */

function colorGap(): Built {
  const group = new THREE.Group();
  group.add(floor(70, L, '#EDEAE2'));

  // the game's own colours (its Jaune, Rouge and Bleu materials); only one exists at a time
  const COLORS = ['#FFF76B', '#FF7676', '#7879FF'];
  const sets = COLORS.map((c) => new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: 1 }));
  const bands = COLORS.map((c) => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.25 }));
  const data = (PATHS as unknown as Record<string, { platforms: number[][]; arches: number[] }>)['color-gap'];
  // Blender [x, depth, height] -> this world's three.js [x, height, -depth]
  const live: THREE.Object3D[] = data.platforms.map(([x, y, z, c]) => box(2.2, 0.3, 1.4, sets[c % 3], x, z + 0.15, -y));
  data.arches.forEach((y, i) => live.push(box(4.8, 0.25, 0.62, bands[i % 3], 0, 4.9, -y)));
  group.add(...live);

  const turn = (t: number) => {
    const on = Math.floor(t / 2.2) % 3;
    sets.forEach((m, i) => {
      const target = i === on ? 1 : 0.08;
      m.opacity += (target - m.opacity) * 0.08;
      m.depthWrite = m.opacity > 0.5;
    });
    bands.forEach((m, i) => m.color.set(i === on ? COLORS[i] : '#F6F4EE'));
  };
  return { group, update: turn, sky: live, skyUpdate: turn, overSplat: true };
}

const BUILDERS: Partial<Record<Slug, (last: boolean) => Built>> = {
  'hello-garden': garden,
  eco,
  'hors-antenne': station,
  feel: night,
  'color-gap': colorGap,
};

export function buildWorld(slug: Slug, last = false): Built {
  return (BUILDERS[slug] ?? garden)(last);
}
