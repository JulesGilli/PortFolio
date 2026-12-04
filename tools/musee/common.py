"""
Shared tools for the museum's Blender scripts (tools/musee/<world>.py).

Blender coordinates: a world runs along +Y from its door (Y = 0) to the next door (Y = 48),
Z is up, metres. The camera walk and the text anchors come from src/musee/paths.json, the
same file the site reads, so the scene is composed for the exact path the visitor follows.
"""

import json
import math
import os
import sys
import time

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
PATHS = json.load(open(os.path.join(REPO, "src", "musee", "paths.json"), encoding="utf-8"))
L = 48.0
T0 = time.time()


def log(*a):
    print(f"[{time.time() - T0:6.1f}s]", *a, flush=True)


def args(default_name):
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else ["preview", "."]
    mode, out = argv[0], argv[1]
    glb = argv[2] if len(argv) > 2 else os.path.join(out, default_name + ".glb")
    os.makedirs(out, exist_ok=True)
    return mode, out, glb


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


# ---------------------------------------------------------------- materials


def lin(hex_):
    h = hex_.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


_mats = {}


def mat(name, color, rough=0.85, emit=None, strength=0.0, checker=None, noise=0.0):
    """Flat colour, optionally a floor checker (second colour, tile size) or a faint noise."""
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    base = (*lin(color), 1)
    if checker:
        c2, size = checker
        coord = nt.nodes.new("ShaderNodeTexCoord")
        ch = nt.nodes.new("ShaderNodeTexChecker")
        ch.inputs["Scale"].default_value = 1 / size
        ch.inputs["Color1"].default_value = base
        ch.inputs["Color2"].default_value = (*lin(c2), 1)
        nt.links.new(coord.outputs["Object"], ch.inputs["Vector"])
        nt.links.new(ch.outputs["Color"], b.inputs["Base Color"])
    elif noise:
        coord = nt.nodes.new("ShaderNodeTexCoord")
        nz = nt.nodes.new("ShaderNodeTexNoise")
        nz.inputs["Scale"].default_value = 3.0
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.inputs["Factor"].default_value = noise
        mix.inputs["A"].default_value = base
        nt.links.new(coord.outputs["Object"], nz.inputs["Vector"])
        nt.links.new(nz.outputs["Color"], mix.inputs["B"])
        nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    else:
        b.inputs["Base Color"].default_value = base
    if emit:
        b.inputs["Emission Color"].default_value = (*lin(emit), 1)
        b.inputs["Emission Strength"].default_value = strength
    _mats[name] = m
    return m


# ---------------------------------------------------------------- geometry

SOLIDS = []  # (name, min, max): every box the camera must not walk into


FACES = {"-z": (0, 3, 2, 1), "+z": (4, 5, 6, 7), "-y": (0, 1, 5, 4), "+x": (1, 2, 6, 5), "+y": (2, 3, 7, 6), "-x": (3, 0, 4, 7)}


def cuboid(name, x0, x1, y0, y1, z0, z1, m, solid=True, only=None):
    """A box. only: the faces to keep (e.g. ('+z',) for a floor), the others are never seen."""
    me = bpy.data.meshes.new(name)
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [FACES[k] for k in (only or FACES)]
    me.from_pydata(v, [], f)
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if solid:
        SOLIDS.append((name, Vector((x0, y0, z0)), Vector((x1, y1, z1))))
    return o


def _sides(inner, axis):
    """Faces to keep on a wall: the room side(s) plus the four edges (jambs, lintels)."""
    other = "y" if axis == "x" else "x"
    keep = [f"-{other}", f"+{other}", "-z", "+z"]
    keep += [f"-{axis}", f"+{axis}"] if inner == "both" else [inner]
    return tuple(keep)


def block(name, centre, size, m, rot=(0.0, 0.0, 0.0), base=False):
    """A box built around its own centre, then turned and placed (cuboid() boxes turn about the
    world origin). base=True: centre[2] is the bottom of the box, not its middle."""
    sx, sy, sz = size
    z0 = 0.0 if base else -sz / 2
    o = cuboid(name, -sx / 2, sx / 2, -sy / 2, sy / 2, z0, z0 + sz, m, solid=False)
    o.location = centre
    o.rotation_euler = rot
    return o


def wall_x(name, x, y0, y1, z0, z1, m, holes=(), t=0.15, inner="both"):
    """A wall in the YZ plane at x, from y0 to y1, with rectangular openings (ya, yb, za, zb).
    inner: '+x', '-x' or 'both', the side(s) seen from a room."""
    keep = _sides(inner, "x")
    y = y0
    for ya, yb, za, zb in sorted(holes):
        if ya > y:
            cuboid(name, x - t / 2, x + t / 2, y, ya, z0, z1, m, only=keep)
        if za > z0:
            cuboid(name, x - t / 2, x + t / 2, ya, yb, z0, za, m, only=keep)
        if zb < z1:
            cuboid(name, x - t / 2, x + t / 2, ya, yb, zb, z1, m, only=keep)
        y = yb
    if y < y1:
        cuboid(name, x - t / 2, x + t / 2, y, y1, z0, z1, m, only=keep)


def wall_y(name, y, x0, x1, z0, z1, m, holes=(), t=0.15, inner="both"):
    """A wall in the XZ plane at y, from x0 to x1, with openings (xa, xb, za, zb)."""
    keep = _sides(inner, "y")
    x = x0
    for xa, xb, za, zb in sorted(holes):
        if xa > x:
            cuboid(name, x, xa, y - t / 2, y + t / 2, z0, z1, m, only=keep)
        if za > z0:
            cuboid(name, xa, xb, y - t / 2, y + t / 2, z0, za, m, only=keep)
        if zb < z1:
            cuboid(name, xa, xb, y - t / 2, y + t / 2, zb, z1, m, only=keep)
        x = xb
    if x < x1:
        cuboid(name, x, x1, y - t / 2, y + t / 2, z0, z1, m, only=keep)


# ---------------------------------------------------------------- lights


def _light(kind, name, loc, power, color):
    d = bpy.data.lights.new(name, kind)
    d.energy = power
    d.color = lin(color)
    o = bpy.data.objects.new(name, d)
    o.location = loc
    bpy.context.scene.collection.objects.link(o)
    return o, d


def area(name, loc, size, power, color="#E8F0E8"):
    o, d = _light("AREA", name, loc, power, color)
    d.shape = "RECTANGLE"
    d.size, d.size_y = size
    return o


def spot(name, loc, target, power, color="#FFE2B8", angle=40, blend=0.5, radius=0.1):
    o, d = _light("SPOT", name, loc, power, color)
    d.spot_size = math.radians(angle)
    d.spot_blend = blend
    d.shadow_soft_size = radius
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


def point(name, loc, power, color="#FFFFFF", radius=0.05):
    o, d = _light("POINT", name, loc, power, color)
    d.shadow_soft_size = radius
    return o


# ---------------------------------------------------------------- props from the games

PROPS = []  # (name, meshes)


def load(path, only=None, label=None):
    """Append a .blend's objects. only: keep just the hierarchy under the object of that name."""
    with bpy.data.libraries.load(path, link=False) as (src, dst):
        dst.objects = list(src.objects)
    objs = [o for o in dst.objects if o is not None and o.type in {"MESH", "EMPTY"}]
    if only:

        def under(o):
            while o is not None:
                if o.name == only:
                    return True
                o = o.parent
            return False

        drop = [o for o in objs if not under(o)]
        objs = [o for o in objs if under(o)]
        for o in drop:
            bpy.data.objects.remove(o)
    root = bpy.data.objects.new(label or os.path.basename(path), None)
    bpy.context.scene.collection.objects.link(root)
    for o in objs:
        bpy.context.scene.collection.objects.link(o)
        if o.parent is None or o.parent not in objs:
            o.parent = root
    return root, [o for o in objs if o.type == "MESH"]


def load_fbx(path, label=None):
    """Import an FBX (Unity's export of a model) under one empty."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path)
    objs = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new(label or os.path.basename(path), None)
    bpy.context.scene.collection.objects.link(root)
    for o in objs:
        if o.parent is None:
            o.parent = root
    return root, [o for o in objs if o.type == "MESH"]


def glow(match, color, strength):
    """Make every material whose name contains `match` emit light (lanterns, candles, glass)."""
    for m in bpy.data.materials:
        if match in m.name and m.use_nodes:
            b = m.node_tree.nodes.get("Principled BSDF")
            if b:
                b.inputs["Emission Color"].default_value = (*lin(color), 1)
                b.inputs["Emission Strength"].default_value = strength


def bbox(meshes):
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return mn, mx


def place(root, meshes, x, y, z=0.0, rot=0.0, scale=1.0, snap=None, name="", gap=0.003):
    """Place by the centre of the footprint, bottom at z. rot in degrees: the props are built
    facing +Y; rot -90 faces +X, 90 faces -X, 180 faces -Y.
    snap: 'x-' / 'x+' / 'y-' / 'y+' pushes that side of the box onto the plane x (or y)."""
    root.rotation_euler = (0, 0, math.radians(rot))
    root.scale = (scale, scale, scale)
    root.location = (0, 0, 0)
    mn, mx = bbox(meshes)
    c = (mn + mx) / 2
    root.location = (x - c.x, y - c.y, z - mn.z)
    if snap:
        mn, mx = bbox(meshes)
        if snap == "x-":
            root.location.x += x - mn.x + gap
        elif snap == "x+":
            root.location.x += x - mx.x - gap
        elif snap == "y-":
            root.location.y += y - mn.y + gap
        elif snap == "y+":
            root.location.y += y - mx.y - gap
    PROPS.append((name or root.name, meshes))
    return root, meshes


# ---------------------------------------------------------------- the walk


def _catmull(points, steps):
    """Centripetal Catmull-Rom, the same curve as THREE.CatmullRomCurve3(points, false, 'centripetal')."""
    out = []
    n = len(points)
    for s in range(n - 1):
        p1, p2 = points[s], points[s + 1]
        p0 = points[s - 1] if s > 0 else p1 + (p1 - p2)
        p3 = points[s + 2] if s + 2 < n else p2 + (p2 - p1)
        dt0 = (p1 - p0).length_squared ** 0.25
        dt1 = (p2 - p1).length_squared ** 0.25
        dt2 = (p3 - p2).length_squared ** 0.25
        if dt1 < 1e-4:
            dt1 = 1.0
        if dt0 < 1e-4:
            dt0 = dt1
        if dt2 < 1e-4:
            dt2 = dt1
        coef = []
        for k in range(3):
            x0, x1, x2, x3 = p0[k], p1[k], p2[k], p3[k]
            t1 = ((x1 - x0) / dt0 - (x2 - x0) / (dt0 + dt1) + (x2 - x1) / dt1) * dt1
            t2 = ((x2 - x1) / dt1 - (x3 - x1) / (dt1 + dt2) + (x3 - x2) / dt2) * dt1
            coef.append((x1, t1, -3 * x1 + 3 * x2 - 2 * t1 - t2, 2 * x1 - 2 * x2 + t1 + t2))
        for i in range(steps):
            t = i / steps
            out.append(Vector([c0 + c1 * t + c2 * t * t + c3 * t * t * t for c0, c1, c2, c3 in coef]))
    out.append(points[-1].copy())
    return out


def walk(slug, next_slug="default", steps=40, last=False):
    """The camera positions and gaze points through this world, with its neighbours' keys so the
    curve bends exactly as it does on the site (the hall before, the next world after).
    last: the museum's last world, whose walk stops at its 5th key (there is no door after it)."""
    keys = (PATHS.get(slug) or PATHS["default"])["keys"]
    nxt = (PATHS.get(next_slug) or PATHS["default"])["keys"]
    before = [(Vector((0, -11, 1.6)), Vector((0, 0, 2.6))), (Vector((0, -3.5, 1.7)), Vector((0, 10, 1.7)))]
    after = [(Vector(p) + Vector((0, L, 0)), Vector(a) + Vector((0, L, 0))) for p, a in nxt[:2]]
    if last:
        keys, after = keys[:5], []
    seq = before + [(Vector(p), Vector(a)) for p, a in keys] + after
    pos = _catmull([p for p, _ in seq], steps)
    aim = _catmull([a for _, a in seq], steps)
    inside = [(p, a) for p, a in zip(pos, aim) if -1.0 <= p.y <= L + 1.0]
    return inside


def panels(slug):
    return (PATHS.get(slug) or PATHS["default"])["panels"]


def check_clearance(path, margin=0.5, eye=0.35):
    """Log every prop or wall the camera would walk into (or brush past closer than margin)."""
    problems = 0
    boxes = [(name, *bbox(meshes)) for name, meshes in PROPS] + SOLIDS
    for name, mn, mx in boxes:
        worst = None
        for p, _ in path:
            if not (mn.z - eye <= p.z <= mx.z + eye):
                continue
            dx = max(mn.x - p.x, 0, p.x - mx.x)
            dy = max(mn.y - p.y, 0, p.y - mx.y)
            d = math.hypot(dx, dy)
            if d < margin and (worst is None or d < worst[0]):
                worst = (d, p.copy())
        if worst:
            problems += 1
            log(f"TOO CLOSE {name}: {worst[0]:.2f} m from the camera at {tuple(round(v, 2) for v in worst[1])}")
    log("clearance:", "clear" if not problems else f"{problems} problem(s)")
    return problems


# ---------------------------------------------------------------- render, bake, export


def setup_cycles(scene, exposure=1.0):
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    scene.cycles.device = "GPU"
    if not scene.world:
        scene.world = bpy.data.worlds.new("World")
    scene.world.use_nodes = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = exposure


def _camera(scene, fov=55):
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens_unit = "FOV"
    cam_data.sensor_fit = "VERTICAL"
    cam_data.angle = math.radians(fov)
    cam = bpy.data.objects.new("Cam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    return cam


def previews(scene, path, out, count=10, size=(640, 360), samples=64):
    cam = _camera(scene)
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    for i in range(count):
        p, a = path[int(i * (len(path) - 1) / (count - 1))]
        cam.location = p
        cam.rotation_euler = (a - p).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(out, f"walk_{i + 1:02d}.png")
        bpy.ops.render.render(write_still=True)
    log("previews", count)
    bpy.data.objects.remove(cam)


def poster(scene, p, a, filepath, size=(1080, 1350), samples=256):
    cam = _camera(scene, fov=60)
    cam.location = p
    cam.rotation_euler = (Vector(a) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.filepath = filepath
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)
    log("poster")


def plan(scene, path, anchors, out, hide=("Ceiling", "Grid", "Header", "Enseigne", "Hanging")):
    """Top view of the whole world, the walk in red, the text anchors as dots."""
    hidden = []
    for o in scene.objects:
        if any(h in o.name for h in hide) or (o.parent and any(h in o.parent.name for h in hide)):
            if not o.hide_render:
                o.hide_render = True
                hidden.append(o)
    red = mat("PlanRed", "#FF2020", emit="#FF2020", strength=8)
    marks = []
    for p, _ in path[::2]:
        marks.append(cuboid("PlanMark", p.x - 0.07, p.x + 0.07, p.y - 0.07, p.y + 0.07, 6.5, 6.6, red, solid=False))
    for key, color in (("title", "#FFD000"), ("cartel", "#00E0FF"), ("line", "#FF00E0")):
        x, y, _ = anchors[key]
        m = mat("Plan_" + key, color, emit=color, strength=8)
        marks.append(cuboid("PlanAnchor", x - 0.3, x + 0.3, y - 0.3, y + 0.3, 6.6, 6.7, m, solid=False))
    sun_o, sun = _light("SUN", "PlanSun", (0, 24, 30), 3.0, "#FFFFFF")
    cam = _camera(scene)
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 50
    cam.location = (0, 24, 40)
    cam.rotation_euler = (0, 0, 0)
    scene.render.resolution_x, scene.render.resolution_y = 600, 1800
    scene.cycles.samples = 32
    scene.render.filepath = os.path.join(out, "plan.png")
    bpy.ops.render.render(write_still=True)
    log("plan")
    for o in marks + [cam, sun_o]:
        bpy.data.objects.remove(o)
    for o in hidden:
        o.hide_render = False


def bake_and_export(scene, name, out, glb, size=4096, samples=1536):
    lights = [o for o in scene.objects if o.type == "LIGHT"]
    meshes = [o for o in scene.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = name
    me = obj.data
    log("joined", len(me.polygons), "faces")

    uv = me.uv_layers.new(name="Bake")
    me.uv_layers.active = uv
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.003)
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(margin=0.003, rotate=True)
    bpy.ops.object.mode_set(mode="OBJECT")

    img = bpy.data.images.new(name + "_Bake", size, size, alpha=False, float_buffer=True)
    for m in me.materials:
        nt = m.node_tree
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = img
        for x in nt.nodes:
            x.select = False
        n.select = True
        nt.nodes.active = n
    scene.cycles.samples = samples
    scene.render.bake.margin = 16
    bpy.ops.object.bake(type="COMBINED", use_clear=True)
    log("baked")

    # the linear bake goes through the scene's view transform (AgX, exposure), like a render
    lm_path = os.path.join(out, name.lower() + "_lightmap.png")
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "8"
    img.save_render(lm_path, scene=scene)
    tex = bpy.data.images.load(lm_path)
    tex.colorspace_settings.name = "sRGB"

    baked = bpy.data.materials.new(name + "_Baked")
    baked.use_nodes = True
    nt = baked.node_tree
    b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = tex
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    me.materials.clear()
    me.materials.append(baked)
    for p in me.polygons:
        p.material_index = 0
    for layer in [u for u in me.uv_layers if u.name != "Bake"]:
        me.uv_layers.remove(layer)
    for o in lights:
        bpy.data.objects.remove(o)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    opts = dict(
        filepath=glb,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=False,
        export_materials="EXPORT",
        export_yup=True,
        export_image_format="WEBP",
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        # fine enough that a poster 2 mm off its wall stays off it (14 bits over 50 m is 3 mm)
        export_draco_position_quantization=18,
        export_draco_texcoord_quantization=16,
    )
    bpy.ops.export_scene.gltf(**opts)
    log("exported", glb, os.path.getsize(glb) // 1024, "KB")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, name.lower() + "_baked.blend"))
