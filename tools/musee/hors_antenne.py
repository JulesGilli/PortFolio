"""
Le musée — monde 01, Hors Antenne.

Builds the diorama from the game's own props (their Blender sources), lights it, then either
renders previews from the camera path or bakes the light into one texture and exports a .glb.

  blender -b -P tools/musee/hors_antenne.py -- preview <out_dir>
  blender -b -P tools/musee/hors_antenne.py -- bake <out_dir> <out.glb>

Blender coordinates: the world runs along +Y from the door (Y = 0) to the next door (Y = 48),
Z is up, metres. See docs/musee-scenes.md for the camera path and the text anchors.
"""

import math
import os
import sys
import time

import bpy
from mathutils import Vector

PROPS = r"C:/Work/HorsAntenne/Assets/_Project/Art/Models/Props"
argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else ["preview", "."]
MODE = argv[0]
OUT = argv[1]
GLB = argv[2] if len(argv) > 2 else os.path.join(OUT, "hors-antenne.glb")
os.makedirs(OUT, exist_ok=True)
T0 = time.time()


def log(*a):
    print(f"[{time.time() - T0:6.1f}s]", *a, flush=True)


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
coll = scene.collection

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


CONCRETE = mat("Concrete", "#5E645D", noise=0.06)
CONCRETE_DARK = mat("ConcreteDark", "#3B403B", noise=0.05)
LINO = mat("Lino", "#47514A", rough=0.55, checker=("#3E4741", 0.6))
STUDIO_FLOOR = mat("StudioFloor", "#161817", rough=0.4)
CARPET = mat("Carpet", "#2C333C", rough=1.0)
CEILING = mat("Ceiling", "#2A302C")
DRAPE = mat("Drape", "#1C1F1E", rough=1.0, noise=0.08)
BLACK = mat("BlackRectangle", "#000000", rough=1.0)
NEON = mat("Neon", "#D5DED6", emit="#E8F0E8", strength=7.0)
NEON_DIM = mat("NeonDim", "#8E9A90", emit="#C7D3C9", strength=1.2)
EXIT_GREEN = mat("ExitSign", "#1F8F4E", emit="#2BD46F", strength=2.0)
REC_RED = mat("RecRed", "#F0463A", emit="#FF4433", strength=6.0)
SCREEN = mat("Screen", "#7FA2B8", emit="#9CC3DA", strength=2.2)
SCREEN_GREEN = mat("ScreenGreen", "#8FB39A", emit="#A9D9B4", strength=1.8)
WOOD = mat("Wood", "#5A4636")

# ---------------------------------------------------------------- geometry helpers


def cuboid(name, x0, x1, y0, y1, z0, z1, m):
    me = bpy.data.meshes.new(name)
    v = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    me.from_pydata(v, [], f)
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    coll.objects.link(o)
    return o


def wall_x(name, x, y0, y1, z0, z1, m, holes=(), t=0.15):
    """A wall in the YZ plane at x, from y0 to y1, with rectangular openings (ya, yb, za, zb)."""
    cuts = sorted(holes)
    y = y0
    for ya, yb, za, zb in cuts:
        if ya > y:
            cuboid(name, x - t / 2, x + t / 2, y, ya, z0, z1, m)
        if za > z0:
            cuboid(name, x - t / 2, x + t / 2, ya, yb, z0, za, m)
        if zb < z1:
            cuboid(name, x - t / 2, x + t / 2, ya, yb, zb, z1, m)
        y = yb
    if y < y1:
        cuboid(name, x - t / 2, x + t / 2, y, y1, z0, z1, m)


def wall_y(name, y, x0, x1, z0, z1, m, holes=(), t=0.15):
    """A wall in the XZ plane at y, from x0 to x1, with openings (xa, xb, za, zb)."""
    x = x0
    for xa, xb, za, zb in sorted(holes):
        if xa > x:
            cuboid(name, x, xa, y - t / 2, y + t / 2, z0, z1, m)
        if za > z0:
            cuboid(name, xa, xb, y - t / 2, y + t / 2, z0, za, m)
        if zb < z1:
            cuboid(name, xa, xb, y - t / 2, y + t / 2, zb, z1, m)
        x = xb
    if x < x1:
        cuboid(name, x, x1, y - t / 2, y + t / 2, z0, z1, m)


def area(name, loc, size, power, color="#E8F0E8", rot=(0, 0, 0)):
    d = bpy.data.lights.new(name, "AREA")
    d.size = size[0]
    d.shape = "RECTANGLE"
    d.size_y = size[1]
    d.energy = power
    d.color = lin(color)
    o = bpy.data.objects.new(name, d)
    o.location = loc
    o.rotation_euler = rot
    coll.objects.link(o)
    return o


def spot(name, loc, target, power, color="#FFE2B8", angle=40, blend=0.5, radius=0.1):
    d = bpy.data.lights.new(name, "SPOT")
    d.energy = power
    d.color = lin(color)
    d.spot_size = math.radians(angle)
    d.spot_blend = blend
    d.shadow_soft_size = radius
    o = bpy.data.objects.new(name, d)
    o.location = loc
    coll.objects.link(o)
    direction = Vector(target) - Vector(loc)
    o.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return o


def point(name, loc, power, color="#FFFFFF", radius=0.05):
    d = bpy.data.lights.new(name, "POINT")
    d.energy = power
    d.color = lin(color)
    d.shadow_soft_size = radius
    o = bpy.data.objects.new(name, d)
    o.location = loc
    coll.objects.link(o)
    return o


# ---------------------------------------------------------------- the game's props


MODELS = os.path.dirname(PROPS)
OTHER = {"Camcorder": os.path.join(MODELS, "Camcorder", "Source~", "Camcorder.blend")}


ONLY = {"Camcorder": "Camcorder"}


def prop(name):
    path = OTHER.get(name) or os.path.join(PROPS, name, "Source~", name + ".blend")
    keep = ONLY.get(name)
    with bpy.data.libraries.load(path, link=False) as (src, dst):
        dst.objects = [n for n in src.objects if not keep or n.startswith(keep)]
    objs = [o for o in dst.objects if o is not None and o.type in {"MESH", "EMPTY"}]
    root = bpy.data.objects.new(name, None)
    coll.objects.link(root)
    for o in objs:
        coll.objects.link(o)
        if o.parent is None or o.parent not in objs:
            o.parent = root
    return root, [o for o in objs if o.type == "MESH"]


def bbox(meshes):
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return mn, mx


def put(name, x, y, z=0.0, rot=0.0, scale=1.0, snap=None):
    """Place a prop by the centre of its footprint. rot in degrees (0 = its front looks toward +Y, as built).
    snap: 'x-' / 'x+' / 'y+' to push its back against a wall plane at x or y."""
    try:
        root, meshes = prop(name)
    except OSError as e:
        log("missing prop", name, e)
        return None, []
    if not meshes:
        return root, meshes
    root.rotation_euler = (0, 0, math.radians(rot))
    root.scale = (scale, scale, scale)
    mn, mx = bbox(meshes)
    c = (mn + mx) / 2
    root.location = (x - c.x, y - c.y, z - mn.z)
    if snap:
        mn, mx = bbox(meshes)
        if snap == "x-":
            root.location.x += x - mn.x
        elif snap == "x+":
            root.location.x += x - mx.x
        elif snap == "y+":
            root.location.y += y - mx.y
        elif snap == "y-":
            root.location.y += y - mn.y
    return root, meshes


# ---------------------------------------------------------------- 1. the corridor (Y 0 to 14)

W = 2.0  # half width
H = 3.0
cuboid("Corridor_Floor", -W, W, 0, 14, -0.1, 0, LINO)
cuboid("Corridor_Ceiling", -W, W, 0, 14, H, H + 0.1, CEILING)
doors_l = [(3.2, 4.3, 0, 2.15), (9.0, 10.1, 0, 2.15)]
doors_r = [(5.6, 6.7, 0, 2.15), (11.2, 12.3, 0, 2.15)]
wall_x("Corridor_WallL", -W - 0.075, 0, 14, 0, H, CONCRETE, holes=doors_l)
wall_x("Corridor_WallR", W + 0.075, 0, 14, 0, H, CONCRETE, holes=doors_r)
# a dark band along the bottom of the walls
cuboid("Corridor_BandL", -W, -W + 0.02, 0, 14, 0, 1.0, CONCRETE_DARK)
cuboid("Corridor_BandR", W - 0.02, W, 0, 14, 0, 1.0, CONCRETE_DARK)
# what is behind the side doors: dark rooms, just a back plate
for ya, yb, *_ in doors_l:
    cuboid("Behind", -W - 1.2, -W - 1.1, ya - 0.3, yb + 0.3, 0, H, CONCRETE_DARK)
for ya, yb, *_ in doors_r:
    cuboid("Behind", W + 1.1, W + 1.2, ya - 0.3, yb + 0.3, 0, H, CONCRETE_DARK)

for i, y in enumerate([1.5, 4.5, 7.5, 10.5, 13.0]):
    m = NEON_DIM if i == 3 else NEON
    cuboid(f"Neon_{i}", -0.6, 0.6, y - 0.15, y + 0.15, H - 0.04, H, m)
    if m is NEON:
        area(f"NeonLight_{i}", (0, y, H - 0.06), (1.2, 0.3), 45)

put("Prop_PorteBattant", -W, 3.75, rot=-90, snap="x-")
put("Prop_PorteBattantHublot", W, 6.15, rot=90, snap="x+")
put("Prop_FireExtinguisher", -W, 7.0, z=0.0, rot=-90, snap="x-")
put("Prop_PosterFrame", W, 8.6, z=1.2, rot=90, snap="x+")
put("Prop_WallClock", -W, 6.6, z=2.15, rot=-90, snap="x-")
put("Prop_Radiateur", W, 3.2, z=0.15, rot=90, snap="x+")
put("Prop_WaitingBench", -W, 12.6, rot=-90, snap="x-")
put("Camcorder", -1.55, 12.3, z=0.46, rot=-60)
put("Prop_MemorialInterieur", W, 1.6, rot=90, snap="x+")
put("Prop_TrashBin", W, 10.0, rot=90, snap="x+")
put("Prop_PlanEvacuation", -W, 1.6, z=1.3, rot=-90, snap="x-")
cuboid("ExitSign", 1.25, 1.7, 13.75, 13.8, 2.62, 2.8, EXIT_GREEN)
# above the way in: the museum's door is 3.6 m high, the corridor 3 m; close the gap
cuboid("Corridor_Header", -W - 0.2, W + 0.2, 0.0, 0.25, H, 4.2, CONCRETE_DARK)

# the black rectangle, standing in the corridor. Nobody put it there.
cuboid("BlackRectangle", 0.55, 1.25, 12.4, 12.42, 0.0, 1.95, BLACK)

# ---------------------------------------------------------------- 2. the studio (Y 14 to 32)

SX = 7.0
SH = 6.0
cuboid("Studio_Floor", -SX, SX, 14, 32, -0.1, 0, STUDIO_FLOOR)
cuboid("Studio_Ceiling", -SX, SX, 14, 32, SH, SH + 0.1, CEILING)
wall_y("Studio_Front", 14.0, -SX, SX, 0, SH, CONCRETE_DARK, holes=[(-W, W, 0, H)])
wall_x("Studio_WallL", -SX - 0.075, 14, 32, 0, SH, CONCRETE_DARK)
wall_x("Studio_WallR", SX - 0.2, 14, 32, 0, SH, DRAPE, t=0.4)  # the curtain side, calm behind the label
# the control-room glass: an opening over the console, a door under
wall_y("Studio_Back", 32.0, -SX, SX, 0, SH, CONCRETE_DARK, holes=[(-4.0, 4.0, 0, 3.2)])
# grid over the set
for y in (17.0, 21.0, 25.0, 29.0):
    cuboid("Grid", -SX, SX, y - 0.06, y + 0.06, 5.3, 5.42, mat("GridMetal", "#2E3330"))
for x in (-4.0, 0.0, 4.0):
    cuboid("Grid", x - 0.06, x + 0.06, 14, 32, 5.42, 5.54, mat("GridMetal", "#2E3330"))

# the news set, facing the way in
put("Prop_NewsBackdrop", -2.4, 25.2, rot=180)
put("Prop_NewsDesk", -2.4, 22.6, rot=180)
put("Prop_AnchorChair", -2.4, 23.6, rot=180)
put("Prop_StudioCamera", -4.4, 18.2, rot=-20)
put("Prop_StudioCamera", -0.6, 18.6, rot=15)
put("Prop_FloorMonitorStand", 0.6, 20.8, rot=150)
put("Prop_StudioLight", -5.6, 21.0, rot=-120)
put("Prop_StudioLight", 0.9, 24.4, rot=140)
put("Prop_TouretCable", -5.8, 27.8)
put("Prop_FlightCaseGrand", 5.4, 30.2, rot=90)
put("Prop_FlightCasePetit", 4.6, 29.4, rot=70)
put("Prop_PiedProjecteur", 5.2, 16.2, rot=-150)
put("Prop_EnseigneCanalEst", -SX, 28.5, z=3.2, rot=-90, snap="x-")
put("Prop_EchelleA", 6.2, 19.0, rot=-100)
put("Prop_PiedC", 4.9, 21.6, rot=-130)
put("Prop_Praticable", 5.2, 26.6, rot=90)
put("Prop_PerchePied", 3.9, 28.2, rot=-160)
put("Prop_ChariotTechnique", 5.6, 23.9, rot=-90)
# the set lights (warm on the desk, cold back light)
spot("Key", (-0.4, 18.4, 4.6), (-2.4, 22.8, 1.0), 900, "#FFE3B5", angle=42)
spot("Fill", (-5.0, 19.0, 4.4), (-2.4, 22.8, 1.0), 380, "#D9E6FF", angle=50)
spot("Back", (-2.4, 28.0, 5.0), (-2.4, 24.6, 1.6), 520, "#9FC0FF", angle=45)
spot("CurtainWash", (1.5, 19.5, 5.2), (6.6, 23.5, 1.8), 700, "#C9D4CC", angle=60, blend=0.9)
area("StudioAmbient", (0, 23, 5.2), (10, 14), 170, "#9FB0A4")
# the red tally on the camera
point("Tally", (-0.6, 18.5, 1.95), 3, "#FF4433")

# ---------------------------------------------------------------- 3. the control room (Y 32 to 48)

RX = 4.0
RH = 3.2
cuboid("Regie_Floor", -RX, RX, 32, 48, -0.1, 0, CARPET)
cuboid("Regie_Ceiling", -RX, RX, 32, 48, RH, RH + 0.1, CEILING)
wall_x("Regie_WallL", -RX - 0.075, 32, 48, 0, RH, CONCRETE)
wall_x("Regie_WallR", RX + 0.075, 32, 48, 0, RH, CONCRETE)
wall_y("Regie_Back", 47.9, -RX, RX, 0, RH, CONCRETE_DARK, holes=[(-W, W, 0, RH)])

put("Prop_RegieConsole", 0.9, 34.4, rot=0)
put("Prop_FauteuilBureau", 1.4, 35.8, rot=170)
put("Prop_FauteuilBureau", 2.8, 36.2, rot=200)
SCREENS = [SCREEN, SCREEN_GREEN, mat("ScreenGrey", "#9AA39C", emit="#C9D1CB", strength=1.4), mat("ScreenOff", "#0E1210", rough=0.3)]


def crt_wall(x_center, y_wall, cols=3, rows=3, seed=0):
    """CRT monitors stacked against the back wall, each with a lit screen."""
    k = seed
    for r in range(rows):
        for c in range(cols):
            x = x_center + (c - (cols - 1) / 2) * 0.56
            root, meshes = put("CrtMonitor", x, y_wall, z=0.75 + r * 0.56, rot=180, snap="y+")
            if not meshes:
                continue
            mn, mx = bbox(meshes)
            scr = SCREENS[(k * 7 + r * 3 + c) % len(SCREENS)]
            k += 1
            cuboid("CrtScreen", mn.x + 0.07, mx.x - 0.07, mn.y - 0.006, mn.y - 0.002, mn.z + 0.12, mx.z - 0.09, scr)
    # the shelf they stand on
    cuboid("CrtShelf", x_center - cols * 0.3, x_center + cols * 0.3, y_wall - 0.5, y_wall, 0, 0.75, mat("ShelfDark", "#1E2421"))


crt_wall(2.95, 47.82, seed=1)
crt_wall(-2.95, 47.82, seed=2)
put("Prop_VcrRack", RX, 39.5, rot=90, snap="x+")
put("Prop_EtagereCassettes", RX, 42.6, rot=90, snap="x+")
put("Prop_EtagereCassettes", -RX, 41.0, rot=-90, snap="x-")
put("TapeDeck", -RX, 44.2, rot=-90, snap="x-")
put("Prop_BaieTechnique", RX, 45.4, rot=90, snap="x+")
for i, y in enumerate([34.5, 38.5, 42.5]):
    cuboid(f"RegieNeon_{i}", -0.6, 0.6, y - 0.15, y + 0.15, RH - 0.04, RH, NEON_DIM)
    area(f"RegieLight_{i}", (0, y, RH - 0.06), (1.2, 0.3), 40, "#C7D3C9")
point("ConsoleGlow", (0.9, 34.0, 1.3), 60, "#9CC3DA", radius=0.6)
point("BankGlowL", (-2.9, 46.4, 1.4), 70, "#A9D9B4", radius=0.8)
point("BankGlowR", (2.9, 46.4, 1.4), 70, "#9CC3DA", radius=0.8)
cuboid("Rec", -RX + 0.03, -RX + 0.05, 37.0, 37.08, 2.4, 2.48, REC_RED)

# ---------------------------------------------------------------- render settings

scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "OPTIX"
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == "OPTIX"
scene.cycles.device = "GPU"
scene.world = bpy.data.worlds.new("Night")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.002, 0.003, 0.002, 1)
scene.view_settings.view_transform = "AgX"
scene.view_settings.exposure = 1.0
log("built", len([o for o in coll.all_objects if o.type == "MESH"]), "meshes")

# the walk, in Blender coordinates (docs/musee-scenes.md)
KEYS = [
    ((0, 3.5, 1.7), (0, 15, 2.2)),
    ((-1.2, 9, 2.0), (1.5, 22, 1.8)),
    ((0.6, 17, 1.7), (3.4, 24, 1.6)),
    ((-0.5, 26, 1.8), (-3.2, 34, 2.2)),
    ((0, 36, 1.8), (0, 48, 1.8)),
    ((0, 44.5, 1.7), (0, 56, 1.7)),
]


def preview():
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens_unit = "FOV"
    cam_data.sensor_fit = "VERTICAL"
    cam_data.angle = math.radians(55)
    cam = bpy.data.objects.new("Cam", cam_data)
    coll.objects.link(cam)
    scene.camera = cam
    scene.render.resolution_x = 960
    scene.render.resolution_y = 540
    scene.cycles.samples = 96
    scene.cycles.use_denoising = True
    for i, (p, a) in enumerate(KEYS):
        cam.location = p
        cam.rotation_euler = (Vector(a) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(OUT, f"preview_{i + 1}.png")
        bpy.ops.render.render(write_still=True)
        log("preview", i + 1)


def bake_and_export(size=4096, samples=768):
    import numpy as np

    lights = [o for o in coll.all_objects if o.type == "LIGHT"]
    meshes = [o for o in coll.all_objects if o.type == "MESH"]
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
    obj.name = "HorsAntenne"
    me = obj.data
    log("joined", len(me.polygons), "faces")

    uv = me.uv_layers.new(name="Bake")
    me.uv_layers.active = uv
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0015)
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(margin=0.0015, rotate=True)
    bpy.ops.object.mode_set(mode="OBJECT")
    log("uv done")

    img = bpy.data.images.new("HA_Bake", size, size, alpha=False, float_buffer=True)
    for m in me.materials:
        nt = m.node_tree
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = img
        for x in nt.nodes:
            x.select = False
        n.select = True
        nt.nodes.active = n
    scene.cycles.samples = samples
    scene.render.bake.margin = 6
    bpy.ops.object.bake(type="COMBINED", use_clear=True)
    log("baked")

    # tone map the linear bake into an 8-bit texture (exposure, soft shoulder, sRGB)
    px = np.empty(size * size * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(-1, 4)
    rgb = px[:, :3] * (2 ** scene.view_settings.exposure)
    rgb = rgb / (1.0 + rgb * 0.55)
    rgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(np.clip(rgb, 0, None), 1 / 2.4) - 0.055)
    out = np.ones_like(px)
    out[:, :3] = np.clip(rgb, 0, 1)
    tex = bpy.data.images.new("HorsAntenne_Lightmap", size, size, alpha=False)
    tex.colorspace_settings.name = "sRGB"
    tex.pixels.foreach_set(out.ravel())
    tex.filepath_raw = os.path.join(OUT, "hors-antenne_lightmap.png")
    tex.file_format = "PNG"
    tex.save()
    log("lightmap saved")

    # one material, one UV map
    baked = bpy.data.materials.new("HorsAntenne_Baked")
    baked.use_nodes = True
    nt = baked.node_tree
    b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = tex
    nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 1.0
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
        filepath=GLB,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=False,
        export_materials="EXPORT",
        export_yup=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_image_format="WEBP",
    )
    try:
        bpy.ops.export_scene.gltf(**opts, export_image_quality=82)
    except TypeError:
        bpy.ops.export_scene.gltf(**opts)
    log("exported", GLB, os.path.getsize(GLB) // 1024, "KB")
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "hors-antenne_baked.blend"))


if MODE == "preview":
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "hors-antenne.blend"))
    preview()
else:
    bake_and_export()
log("done")
