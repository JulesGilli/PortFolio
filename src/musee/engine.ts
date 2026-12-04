import * as THREE from 'three';
import { DOORS, KEYS, L, MUSEUM } from './plan';
import { AMBIENCE, HALL_AMBIENCE, buildDoor, buildHall, buildWorld, type Ambience } from './worlds';
import { cahierOf, bySlug } from '../data/games';

export interface MuseumHandle {
  /** curve parameter to move to; snap = jump there at once (reduced motion) */
  setTarget: (t: number, snap?: boolean) => void;
  dispose: () => void;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

/** Throws if WebGL is unavailable: the page then keeps its flat fallback. */
export function createMuseum(canvas: HTMLCanvasElement, start: number): MuseumHandle {
  const dpr = window.devicePixelRatio || 1;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 2, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(dpr, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const bg = new THREE.Color(HALL_AMBIENCE.bg);
  scene.background = bg;
  const fog = new THREE.Fog(bg.clone(), HALL_AMBIENCE.near, HALL_AMBIENCE.far);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 160);

  const hemi = new THREE.HemisphereLight('#ffffff', '#888888', 2);
  const sun = new THREE.DirectionalLight('#ffffff', 1);
  sun.position.set(6, 12, 8);
  scene.add(hemi, sun);

  const hall = buildHall();
  scene.add(hall.group);
  const worlds = MUSEUM.map((slug, i) => {
    const w = buildWorld(slug);
    w.group.position.z = -i * L;
    scene.add(w.group);
    return w;
  });
  const doors = DOORS.map((z, i) => {
    const before = i === 0 ? null : cahierOf(bySlug(MUSEUM[i - 1]));
    const d = before ? buildDoor(before.spot, before.ink) : buildDoor('#C8321F', '#121212');
    d.group.position.z = z;
    scene.add(d.group);
    return d;
  });

  const pos = new THREE.CatmullRomCurve3(
    KEYS.map((k) => new THREE.Vector3(...k.p)),
    false,
    'centripetal',
  );
  const aim = new THREE.CatmullRomCurve3(
    KEYS.map((k) => new THREE.Vector3(...k.a)),
    false,
    'centripetal',
  );

  // zone 0 is the hall, zone i + 1 is world i
  const zones: Ambience[] = [HALL_AMBIENCE, ...MUSEUM.map((s) => AMBIENCE[s] ?? HALL_AMBIENCE)];
  const cA = new THREE.Color();
  const cB = new THREE.Color();
  function ambience(z: number) {
    let from = zones[0];
    let to = zones[0];
    let f = 0;
    const d = DOORS.findIndex((dz) => Math.abs(z - dz) < 2.5);
    if (d >= 0) {
      from = zones[d];
      to = zones[d + 1];
      f = smooth((DOORS[d] + 2.5 - z) / 5);
    } else {
      from = to = zones[z > 0 ? 0 : Math.min(MUSEUM.length, Math.floor(-z / L) + 1)];
    }
    bg.lerpColors(cA.set(from.bg), cB.set(to.bg), f);
    fog.color.copy(bg);
    fog.near = THREE.MathUtils.lerp(from.near, to.near, f);
    fog.far = THREE.MathUtils.lerp(from.far, to.far, f);
    hemi.color.lerpColors(cA.set(from.sky), cB.set(to.sky), f);
    hemi.groundColor.lerpColors(cA.set(from.ground), cB.set(to.ground), f);
    hemi.intensity = THREE.MathUtils.lerp(from.hemi, to.hemi, f);
    sun.intensity = THREE.MathUtils.lerp(from.sun, to.sun, f);
  }

  let target = start;
  let shown = start;
  let raf = 0;
  let visible = false;
  let last = performance.now();
  const p = new THREE.Vector3();
  const a = new THREE.Vector3();

  function frame(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    shown += (target - shown) * (1 - Math.exp(-dt * 4.5));
    if (Math.abs(target - shown) < 1e-5) shown = target;
    pos.getPoint(shown, p);
    aim.getPoint(shown, a);
    camera.position.copy(p);
    camera.lookAt(a);
    ambience(p.z);
    doors.forEach((d, i) => d.setOpen(smooth((DOORS[i] + 8 - p.z) / 4.5)));
    const time = now / 1000;
    worlds.forEach((w) => w.update?.(time));
    renderer.render(scene, camera);
    raf = visible ? requestAnimationFrame(frame) : 0;
  }

  function resize() {
    const box = canvas.parentElement ?? canvas;
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 70 : 55;
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas.parentElement ?? canvas);

  // draw only while the museum is on screen
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    if (visible && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  });
  io.observe(canvas);

  return {
    setTarget(t, snap) {
      target = t;
      if (snap) shown = t;
    },
    dispose() {
      visible = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          const m = mesh.material;
          (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
        }
      });
      renderer.dispose();
    },
  };
}
