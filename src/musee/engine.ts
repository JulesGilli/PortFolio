import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { BASE, DOORS, KEYS, L, LIGHT_SCENES, MUSEUM, SCENES, zoneOf, type V3 } from './plan';
import { AMBIENCE, HALL_AMBIENCE, PORTAL_STENCIL, buildDoor, buildHall, buildPortal, buildWorld, paintGlass, throughPortal, type Ambience } from './worlds';
import { cahierOf, bySlug } from '../data/games';

/** A piece of HTML that floats in the scene, anchored at a point, `width` metres wide. */
export interface PanelRef {
  el: HTMLElement;
  zone: number;
  at: V3;
  width: number;
  near: number;
  /** on a narrow screen, the least share of its width the panel takes (0: scaled with the distance only) */
  readable?: number;
}

export interface MuseumHandle {
  /** scroll progress through the museum, 0..1 */
  setProgress: (p: number) => void;
  setPanels: (panels: PanelRef[]) => void;
  /** skip the glide and stand at the target at once */
  jump: () => void;
  /** dev: hold the camera at a world matrix (column-major) and vertical fov, or give it back to the walk (null) */
  pose: (m: number[] | null, fovY?: number) => { x: number; y: number; z: number };
  dispose: () => void;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

/** Throws if WebGL is unavailable: the page then keeps its flat fallback. */
export function createMuseum(canvas: HTMLCanvasElement, opts: { start: number; still: boolean; onZone: (zone: number) => void }): MuseumHandle {
  const dpr = window.devicePixelRatio || 1;
  // a phone, a tablet, a small window: the light worlds, and fewer pixels to fill with splats
  const light = window.matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: dpr < 2, stencil: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(dpr, light ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  if (import.meta.env.DEV) Object.assign(window, { museeScene: scene, THREE });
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
    const w = buildWorld(slug, i === MUSEUM.length - 1);
    w.group.position.set(0, BASE[i], -i * L);
    scene.add(w.group);
    return w;
  });

  // the real scenes replace their placeholder once loaded: light is baked, so they are drawn unlit
  const base = import.meta.env.BASE_URL;
  const draco = new DRACOLoader().setDecoderPath(`${base}draco/`);
  const gltf = new GLTFLoader().setDRACOLoader(draco);
  let disposed = false;
  // worlds whose scene just arrived: a portal's stencil is set on them again
  const fresh = new Set<number>();
  // a world captured from the game itself: a Gaussian splat (its sky is a panorama, AMBIENCE.skyMap). Each splat
  // world has its own Spark renderer on its own layer, drawn in a pass of its own after the rest of the scene: the
  // world one stands in around the pane ahead, the next one only inside it (the frame loop sets the stencil test).
  const splatPasses = new Map<number, THREE.ShaderMaterial>();
  const layerOf = (i: number) => 1 + i;
  async function loadSplat(i: number, url: string) {
    const { SparkRenderer, SplatMesh } = await import('@sparkjsdev/spark');
    if (disposed) return;
    const mesh = new SplatMesh({ url: `${base}${url}` });
    await mesh.initialized;
    if (disposed) return;
    // on a phone the splats' faint outer halos are cut a little sooner: less to blend, the same picture
    const spark = new SparkRenderer({ renderer, ...(light ? { maxStdDev: Math.sqrt(5) } : {}) });
    spark.material.stencilWrite = true;
    spark.material.stencilRef = PORTAL_STENCIL;
    spark.material.stencilZPass = THREE.KeepStencilOp;
    spark.layers.set(layerOf(i));
    mesh.traverse((o) => o.layers.set(layerOf(i)));
    scene.add(spark);
    // the placeholder goes, except what lives over the captured world (Color GAP's colours)
    const w = worlds[i];
    const keep = new Set(w.overSplat ? (w.sky ?? []) : []);
    [...w.group.children].forEach((child) => {
      if (keep.has(child)) return;
      w.group.remove(child);
      child.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
    });
    w.group.add(mesh);
    worlds[i] = { group: w.group, update: w.overSplat ? w.skyUpdate : undefined };
    splatPasses.set(i, spark.material);
    fresh.add(i);
  }

  // the splats are heavy (tens of MB together): one after the other, in the order of the visit
  let splatQueue: Promise<void> = Promise.resolve();
  MUSEUM.forEach((slug, i) => {
    const url = (light && LIGHT_SCENES[slug]) || SCENES[slug];
    if (!url) return;
    if (/\.(ply|spz|sog|splat|ksplat)$/i.test(url)) {
      splatQueue = splatQueue.then(() =>
        loadSplat(i, url).catch(() => {
          /* keep the placeholder */
        }),
      );
      return;
    }
    gltf.load(
      `${base}${url}`,
      (res) => {
        if (disposed) return;
        res.scene.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          const old = mesh.material as THREE.MeshStandardMaterial;
          mesh.material = new THREE.MeshBasicMaterial({ map: old.map ?? null, color: old.map ? 0xffffff : old.color });
          old.dispose();
        });
        // the placeholder goes, except its live sky (stars, moon) which stays over the baked scene
        const w = worlds[i];
        const keep = new Set(w.sky ?? []);
        [...w.group.children].forEach((child) => {
          if (keep.has(child)) return;
          w.group.remove(child);
          child.traverse((o) => {
            const mesh = o as THREE.Mesh;
            if (mesh.isMesh) mesh.geometry.dispose();
          });
        });
        w.group.add(res.scene);
        worlds[i] = { group: w.group, update: w.skyUpdate };
        fresh.add(i);
      },
      undefined,
      () => {
        /* keep the placeholder */
      },
    );
  });
  // the hall's door fills the view; between worlds, a wall around the mark, or in an open landscape a frame
  // standing in it. Through the mark, a pane with the next world's sky; that world is drawn only there.
  const doors = DOORS.map((z, i) => {
    const before = i === 0 ? null : cahierOf(bySlug(MUSEUM[i - 1]));
    const portal = i > 0 && !!AMBIENCE[MUSEUM[i - 1]]?.outdoor;
    const d = !before
      ? buildDoor('#C8321F', '#121212')
      : portal
        ? buildPortal(before.spot)
        : buildDoor(before.spot, before.ink, { w: 13, h: 12 });
    d.group.position.set(0, BASE[i], z);
    paintGlass(d, (AMBIENCE[MUSEUM[i]] ?? HALL_AMBIENCE).bg, null);
    scene.add(d.group);
    return { ...d, portal, through: false };
  });

  // the walk: positions at a steady speed (arc length). The gaze looks down the way ahead, leaning a little
  // toward the text being read (see frame), never swinging from one sight to the next
  const pos = new THREE.CatmullRomCurve3(
    KEYS.map((k) => new THREE.Vector3(...k.p)),
    false,
    'centripetal',
  );
  pos.arcLengthDivisions = 2000;
  const walk = pos.getLength();

  const zones: Ambience[] = [HALL_AMBIENCE, ...MUSEUM.map((s) => AMBIENCE[s] ?? HALL_AMBIENCE)];
  const cA = new THREE.Color();
  const cB = new THREE.Color();
  // the game's own skies, for the worlds captured as splats
  const skyMaps: (THREE.Texture | null)[] = zones.map(() => null);
  zones.forEach((zn, i) => {
    const file = (light && zn.skyMapLight) || zn.skyMap;
    if (!file) return;
    new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}${file}`, (tex) => {
      tex.mapping = THREE.EquirectangularReflectionMapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      skyMaps[i] = tex;
      // and in the pane of the door that leads there
      if (i > 0) paintGlass(doors[i - 1], zn.bg, tex);
    });
  });
  function ambience(z: number) {
    let from: Ambience;
    let to: Ambience;
    let f = 0;
    let here: number;
    const d = DOORS.findIndex((dz) => Math.abs(z - dz) < 2.5);
    if (d >= 0) {
      from = zones[d];
      to = zones[d + 1];
      f = smooth((DOORS[d] + 2.5 - z) / 5);
      here = f < 0.5 ? d : d + 1;
    } else {
      here = zoneOf(z);
      from = to = zones[here];
    }
    scene.background = skyMaps[here] ?? bg;
    bg.lerpColors(cA.set(from.bg), cB.set(to.bg), f);
    fog.color.copy(bg);
    fog.near = THREE.MathUtils.lerp(from.near, to.near, f);
    fog.far = THREE.MathUtils.lerp(from.far, to.far, f);
    hemi.color.lerpColors(cA.set(from.sky), cB.set(to.sky), f);
    hemi.groundColor.lerpColors(cA.set(from.ground), cB.set(to.ground), f);
    hemi.intensity = THREE.MathUtils.lerp(from.hemi, to.hemi, f);
    sun.intensity = THREE.MathUtils.lerp(from.sun, to.sun, f);
  }

  // the gaze leans a little toward the mouse (not on touch screens, not with reduced motion)
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || opts.still) return;
    look.tx = (e.clientX / window.innerWidth) * 2 - 1;
    look.ty = (e.clientY / window.innerHeight) * 2 - 1;
  };
  const onLeave = () => {
    look.tx = look.ty = 0;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });
  document.documentElement.addEventListener('mouseleave', onLeave);

  let panels: PanelRef[] = [];
  const sizes = new Map<HTMLElement, number>();
  // how visible each panel was at the last frame: the gaze leans toward the one being read
  const seenPanels = new Map<PanelRef, number>();
  const anchor = new THREE.Vector3();
  const inView = new THREE.Vector3();
  let viewW = 1;
  let viewH = 1;

  function placePanels(zone: number) {
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // held upright, the view is narrow: the texts shrink with it, so that a title still fits across the screen
    const narrow = Math.min(1, Math.max(0.45, camera.aspect / 0.95));
    // on a narrow screen the label and the line would share the same edge: the nearer one is shown, the other
    // waits until it has gone
    let nearest = Infinity;
    let nearestAlpha = 0;
    const drawn: { panel: PanelRef; el: HTMLElement; alpha: number; depth: number; readable: boolean }[] = [];
    for (const panel of panels) {
      const el = panel.el;
      anchor.set(...panel.at);
      inView.copy(anchor).applyMatrix4(camera.matrixWorldInverse);
      const depth = -inView.z;
      let alpha = 0;
      if (panel.zone === zone && depth > 0.5) {
        anchor.project(camera);
        let x = (anchor.x + 1) * 0.5 * viewW;
        const y = (1 - anchor.y) * 0.5 * viewH;
        let w = sizes.get(el);
        if (!w) {
          w = el.offsetWidth || 1;
          sizes.set(el, w);
        }
        let scale = (panel.width * narrow * viewH) / (2 * depth * tan) / w;
        if (narrow < 1 && panel.readable) scale = Math.max(scale, (panel.readable * viewW) / w);
        // and the ones aside, out of the narrow view, slide along its edge instead of leaving the screen
        const reach = narrow < 1 ? 2.8 : 1.6;
        if (narrow < 1) {
          const half = Math.min((w * scale) / 2, viewW / 2 - 12);
          x = Math.min(viewW - 12 - half, Math.max(12 + half, x));
        }
        alpha = smooth((30 - depth) / 7) * smooth((depth - panel.near) / 3) * (Math.abs(anchor.x) < reach ? 1 : 0);
        if (alpha > 0.001) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale.toFixed(4)}) translate(-50%, -50%)`;
      }
      const readable = narrow < 1 && !!panel.readable;
      if (readable && alpha > 0.001 && depth < nearest) {
        nearest = depth;
        nearestAlpha = alpha;
      }
      drawn.push({ panel, el, alpha, depth, readable });
    }
    for (const d of drawn) {
      const alpha = d.readable && d.depth > nearest ? d.alpha * (1 - nearestAlpha) : d.alpha;
      d.el.style.opacity = alpha.toFixed(3);
      d.el.style.visibility = alpha > 0.02 ? 'visible' : 'hidden';
      seenPanels.set(d.panel, alpha);
    }
  }

  let target = clamp01(opts.start);
  let shown = target;
  let raf = 0;
  let visible = false;
  let last = performance.now();
  let zone = -1;
  let held: THREE.Matrix4 | null = null;
  const p = new THREE.Vector3();
  const a = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const toText = new THREE.Vector3();
  const gaze = new THREE.Vector3();
  let gazeSet = false;
  // the door is crossed this far before its plane: the next world takes the whole view at once (the near plane
  // never cuts its pane, and the world left behind is never seen around it)
  const CROSS = 0.25;

  function frame(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    shown = opts.still ? target : shown + (target - shown) * (1 - Math.exp(-dt * 3));
    if (Math.abs(target - shown) < 1e-6) shown = target;
    const t = pos.getUtoTmapping(shown, shown * walk);
    pos.getPoint(t, p);
    // the gaze: down the way, 9 m ahead, at the eye's height there (the ground may climb)
    pos.getPoint(pos.getUtoTmapping(Math.min(1, shown + 9 / walk), 0), ahead);
    ahead.sub(p);
    if (ahead.lengthSq() < 4) pos.getTangent(t, ahead);
    ahead.normalize();
    // leaning toward the text being read: a little for a title (it is ahead anyway), more for a label aside
    let lean = 0;
    seenPanels.forEach((alpha, panel) => {
      if (panel.zone !== zone || alpha < 0.05) return;
      const k = alpha * (panel.readable ? 0.28 : 0.12);
      if (k <= lean) return;
      lean = k;
      toText.set(...panel.at).sub(p).normalize();
    });
    if (lean > 0) ahead.lerp(toText, lean).normalize();
    if (!gazeSet || opts.still) {
      gaze.copy(ahead);
      gazeSet = true;
    } else gaze.lerp(ahead, 1 - Math.exp(-dt * 1.6)).normalize();
    a.copy(p).add(gaze);
    look.x += (look.tx - look.x) * (1 - Math.exp(-dt * 2.5));
    look.y += (look.ty - look.y) * (1 - Math.exp(-dt * 2.5));
    if (held) {
      held.decompose(camera.position, camera.quaternion, a);
      p.copy(camera.position);
    } else {
      camera.position.copy(p);
      camera.position.x += look.x * 0.12;
      camera.position.y -= look.y * 0.06;
      camera.lookAt(a);
      camera.rotateY(-look.x * 0.07);
      camera.rotateX(-look.y * 0.045);
    }
    camera.updateMatrixWorld();

    ambience(p.z - CROSS);
    doors.forEach((d, i) => d.setOpen(smooth((DOORS[i] + 8 - p.z) / 4.5)));
    const z = zoneOf(p.z - CROSS);
    if (z !== zone) {
      zone = z;
      opts.onZone(z);
    }
    const time = now / 1000;
    worlds.forEach((w, i) => {
      const d = doors[i];
      // seen through its door from the world before: the last 12 m of a walk, all of it through a portal
      w.group.visible = z === i + 1 || (z === i && (d.portal || p.z < DOORS[i] + 12));
      // until the eye is through the door, the world beyond is drawn in its pane only
      const before = p.z > DOORS[i] + CROSS;
      d.glass.visible = before;
      if (d.through !== before || fresh.has(i)) {
        d.through = before;
        throughPortal(w.group, before);
      }
      if (w.group.visible) w.update?.(time);
    });
    fresh.clear();
    camera.layers.set(0);
    renderer.render(scene, camera);
    // the splats, world by world, over what is drawn (its depth and the panes' stencil kept): the world one stands
    // in around the pane ahead, the one beyond it only inside
    if (splatPasses.size) {
      const sky = scene.background;
      scene.background = null;
      renderer.autoClear = false;
      splatPasses.forEach((material, i) => {
        if (!worlds[i].group.visible) return;
        material.stencilFunc = i === z - 1 ? THREE.NotEqualStencilFunc : THREE.EqualStencilFunc;
        camera.layers.set(layerOf(i));
        renderer.render(scene, camera);
      });
      camera.layers.set(0);
      renderer.autoClear = true;
      scene.background = sky;
    }
    placePanels(z);
    raf = visible ? requestAnimationFrame(frame) : 0;
  }

  function resize() {
    const box = canvas.parentElement ?? canvas;
    viewW = box.clientWidth;
    viewH = box.clientHeight;
    if (!viewW || !viewH) return;
    renderer.setSize(viewW, viewH, false);
    camera.aspect = viewW / viewH;
    camera.fov = camera.aspect < 0.8 ? 74 : 55;
    camera.updateProjectionMatrix();
    sizes.clear();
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
    setProgress(v) {
      target = clamp01(v);
    },
    setPanels(list) {
      panels = list;
      sizes.clear();
    },
    jump() {
      shown = target;
    },
    pose(m, fovY) {
      held = m ? new THREE.Matrix4().fromArray(m) : null;
      camera.fov = fovY ?? (camera.aspect < 0.8 ? 74 : 55);
      camera.updateProjectionMatrix();
      return { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    },
    dispose() {
      disposed = true;
      draco.dispose();
      visible = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.documentElement.removeEventListener('mouseleave', onLeave);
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
