"""
Le musée — monde 02, Feel, built only from the game's own models (Assets/_Project/Modeles).
The landscape packs Feel uses in the game are not redistributable, so the ground is generated
here; the sky (stars, moon, a shooting star) stays live in the site.

  blender -b -P tools/musee/feel.py -- preview C:/Work/_Musee/feel
  blender -b -P tools/musee/feel.py -- bake C:/Work/_Musee/feel public/musee/feel.glb
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import (  # noqa: E402
    L,
    args,
    bake_and_export,
    bbox,
    block,
    check_clearance,
    cuboid,
    glow,
    load_fbx,
    log,
    mat,
    panels,
    place,
    plan,
    point,
    poster,
    previews,
    reset,
    setup_cycles,
    walk,
)
import bpy  # noqa: E402
from mathutils import Vector, noise  # noqa: E402

SLUG = "feel"
MODE, OUT, GLB = args(SLUG)
MODELS = r"C:/Work/Feel/Assets/_Project/Modeles"
scene = reset()
rnd = random.Random(1377)
path = walk(SLUG, "color-gap")


def path_x(y):
    """Where the walk is, sideways, at depth y (to keep the ground flat and clear under it)."""
    best = min(path, key=lambda pa: abs(pa[0].y - y))
    return best[0].x


def model(name, x, y, z=0.0, rot=0.0, scale=1.0, snap=None):
    root, meshes = load_fbx(os.path.join(MODELS, name + ".fbx"), label=name)
    return place(root, meshes, x, y, z, rot, scale, snap, name)


# ---------------------------------------------------------------- the ground

GRASS = mat("Grass", "#2C3A25", rough=1.0, noise=0.18)
EARTH = mat("Earth", "#4A4237", rough=1.0, noise=0.12)
STONE = mat("PathStone", "#6E6A62", rough=0.9, noise=0.1)
SAND = mat("Sand", "#6B5E48", rough=1.0, noise=0.1)
WATER = mat("Water", "#0E1A3A", rough=0.15)
WOOD = mat("Post", "#2B1E14", rough=0.9)
PAGE = mat("Page", "#C9B993", rough=1.0)
GRASS_TUFT = mat("Tuft", "#3B4A2C", rough=1.0)


def height(x, y):
    """Gentle ground, flat along the walk, rising into hills on both sides, falling to the sea."""
    h = noise.noise(Vector((x * 0.08, y * 0.08, 0.3))) * 0.6
    side = abs(x - path_x(y))
    h *= min(1.0, max(0.0, (side - 1.6) / 3.0))
    h += max(0.0, abs(x) - 9.0) ** 1.35 * 0.22  # the hills that frame the view
    if y > 38:  # the shore
        h -= (y - 38) * 0.12 * max(0.0, 1 - max(0.0, abs(x) - 9.0) / 8)
    return h


def ground():
    nx, ny = 70, 54
    x0, x1, y0, y1 = -28.0, 28.0, 0.01, 47.99
    me = bpy.data.meshes.new("Ground")
    verts = []
    for j in range(ny + 1):
        y = y0 + (y1 - y0) * j / ny
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx
            verts.append((x, y, height(x, y)))
    faces = []
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    me.from_pydata(verts, [], faces)
    me.materials.append(GRASS)
    me.materials.append(SAND)
    for f in me.polygons:
        c = f.center
        if c.y > 40.5 and abs(c.x) < 11:
            f.material_index = 1
    o = bpy.data.objects.new("Ground", me)
    scene.collection.objects.link(o)
    return o


ground()
cuboid("Sea", -28, 28, 42.0, 47.99, -0.95, -0.9, WATER, solid=False, only=("+z",))

# stepping stones along the walk
y = 1.0
while y < 41:
    x = path_x(y) + rnd.uniform(-0.25, 0.25)
    w, d = rnd.uniform(0.55, 0.85), rnd.uniform(0.45, 0.7)
    block("Stone", (x, y, height(x, y) - 0.05), (w, d, 0.09), STONE, rot=(0, 0, rnd.uniform(-0.4, 0.4)), base=True)
    y += rnd.uniform(0.75, 0.95)

# grass tufts, away from the walk
for _ in range(420):
    x, y = rnd.uniform(-14, 14), rnd.uniform(1, 40)
    if abs(x - path_x(y)) < 1.3:
        continue
    h = height(x, y)
    for k in range(3):
        tall = rnd.uniform(0.18, 0.42)
        block("Tuft", (x + rnd.uniform(-0.05, 0.05), y + rnd.uniform(-0.05, 0.05), h - 0.02), (0.03, 0.03, tall), GRASS_TUFT, rot=(rnd.uniform(-0.35, 0.35), rnd.uniform(-0.35, 0.35), rnd.uniform(0, math.tau)), base=True)

# ---------------------------------------------------------------- 1. the alley of standing stones (Y 0 to 15)

for i, (x, y, rot) in enumerate(((-3.4, 4.0, 10), (3.6, 6.5, -20), (-3.9, 10.0, 35), (3.2, 12.5, 5), (-2.9, 15.5, -15))):
    model("Menhir", x, y, z=height(x, y) - 0.15, rot=rot, scale=0.9 + 0.15 * (i % 3))


def lantern_post(x, y, side):
    """A wooden post with an arm, one of the game's lanterns hanging from it, and its warm light."""
    h = height(x, y)
    cuboid("Post", x - 0.06, x + 0.06, y - 0.06, y + 0.06, h - 0.1, h + 2.35, WOOD)
    ax = x + side * 0.45
    cuboid("PostArm", min(x, ax), max(x, ax), y - 0.04, y + 0.04, h + 2.25, h + 2.33, WOOD, solid=False)
    root, meshes = load_fbx(os.path.join(MODELS, "Lanterne.fbx"), label="Lanterne")
    place(root, meshes, ax, y, z=h + 1.9, name="Lanterne")
    point("LanternLight", (ax, y, h + 1.95), 90, "#FFAA55", radius=0.05)


lantern_post(1.6, 2.5, -1)
lantern_post(-1.8, 8.0, 1)
lantern_post(1.9, 13.5, -1)

# ---------------------------------------------------------------- 2. the astronomer's observatory (Y 15 to 30)

OX, OY = 5.4, 24.6
model("Observatoire", OX, OY, z=height(OX, OY) - 0.2, rot=-20)
top = height(OX, OY) - 0.2 + 1.08

# the armillary sphere, the game's three rings at ten times their size, on a stone pillar
arm = bpy.data.objects.new("Armillary", None)
scene.collection.objects.link(arm)
cuboid("ArmillaryPillar", OX - 0.18, OX + 0.18, OY - 0.18, OY + 0.18, top, top + 1.2, mat("Pillar", "#5A5852", noise=0.1))
centre = Vector((OX, OY, top + 1.2 + 1.75))
for name, rot in (("AnneauMeridien", (math.pi / 2, 0, 0)), ("AnneauEquateur", (math.radians(42), 0, 0)), ("AnneauEcliptique", (math.radians(42 + 23.4), 0, math.radians(25)))):
    root, meshes = load_fbx(os.path.join(MODELS, name + ".fbx"), label=name)
    root.scale = (10, 10, 10)
    root.rotation_euler = rot
    root.location = centre
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.22, location=centre)
bpy.context.active_object.data.materials.append(mat("Brass", "#A8762A", rough=0.4))

model("DalleSoleil", 2.9, 26.8, z=height(2.9, 26.8) + 0.01, rot=15)
model("Coffre", 3.4, 20.9, z=height(3.4, 20.9), rot=-110)
model("Planche", 4.0, 21.6, z=height(4.0, 21.6) + 0.48, rot=30)
model("Pelote", 3.0, 21.4, z=height(3.0, 21.4), rot=60)
for i in range(4):
    model("Branche", -4.5 + i * 0.4, 20.0 + i * 0.7, z=height(-4.5, 20) + 0.02, rot=rnd.uniform(0, 180))
# the astronomer's pages, on the ground and caught in the grass
for i in range(14):
    x, y = rnd.uniform(1.6, 7.5), rnd.uniform(18.5, 30)
    if abs(x - path_x(y)) < 1.2:
        continue
    block("Page", (x, y, height(x, y) + 0.03), (0.2, 0.28, 0.004), PAGE, rot=(rnd.uniform(-0.12, 0.12), rnd.uniform(-0.12, 0.12), rnd.uniform(0, math.pi)))
lantern_post(2.2, 23.0, 1)

# ---------------------------------------------------------------- 3. the holed stone and the boat on the shore (Y 30 to 48)

model("PierrePercee", -3.6, 37.2, z=height(-3.6, 37.2) - 0.1, rot=70)
model("Menhir", 3.8, 33.5, z=height(3.8, 33.5) - 0.15, rot=-40)
root, meshes = model("Chaloupe", -6.2, 42.6, z=height(-6.2, 42.6) - 0.35, rot=55)
glow("verre_lanterne", "#FFB060", 6.0)
glow("lueur_trous", "#FF9A3C", 8.0)
glow("corne_translucide", "#FFB46A", 1.2)
mn, mx = bbox(meshes)
point("BoatLantern", ((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mx.z + 0.2), 40, "#FFAA55", radius=0.08)
lantern_post(-1.7, 40.5, 1)

# ---------------------------------------------------------------- light: the moon, a night sky, the lanterns

setup_cycles(scene, exposure=1.6)
bg = scene.world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.012, 0.016, 0.06, 1)
bg.inputs["Strength"].default_value = 0.55
moon = bpy.data.lights.new("Moon", "SUN")
moon.energy = 0.6
moon.color = (0.62, 0.72, 1.0)
moon.angle = math.radians(1.5)
mo = bpy.data.objects.new("Moon", moon)
mo.rotation_euler = (math.radians(55), 0, math.radians(-140))
scene.collection.objects.link(mo)

log("built", len([o for o in scene.objects if o.type == "MESH"]), "meshes")
check_clearance(path)

if MODE == "preview":
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, SLUG + ".blend"))
    plan(scene, path, panels(SLUG), OUT)
    poster(scene, (0.4, 16.0, 1.75), (5.0, 25.0, 2.6), os.path.join(OUT, "poster.png"))
    previews(scene, path, OUT)
else:
    bake_and_export(scene, "Feel", OUT, GLB)
log("done")
