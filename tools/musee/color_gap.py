"""
Le musée — monde 03, Color GAP: a white world where one colour exists at a time.
Its three rooms (Le Gué, Le Puits, Les Portes) rebuilt from scratch: the game's landscape uses
store packs that cannot be redistributed. The coloured platforms and the arches' colour bands
are not baked: they live in the site (src/musee/worlds.ts) and take turns, as in the game.

  blender -b -P tools/musee/color_gap.py -- preview C:/Work/_Musee/color-gap
  blender -b -P tools/musee/color_gap.py -- bake C:/Work/_Musee/color-gap public/musee/color-gap.glb
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import (  # noqa: E402
    PATHS,
    SOLIDS,
    args,
    bake_and_export,
    block,
    check_clearance,
    cuboid,
    log,
    mat,
    panels,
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

SLUG = "color-gap"
MODE, OUT, GLB = args(SLUG)
scene = reset()
rnd = random.Random(2026)
path = walk(SLUG, last=True)
DATA = PATHS[SLUG]


def path_x(y):
    return min(path, key=lambda pa: abs(pa[0].y - y))[0].x


SNOW = mat("Snow", "#EFEDE6", rough=1.0, noise=0.05)
WHITE = mat("White", "#F6F4EE", rough=0.8)
STONE = mat("WhiteStone", "#E4E1D8", rough=0.9, noise=0.06)
WATER = mat("PaleWater", "#CCD7DF", rough=0.2)
THORN = mat("Thorn", "#1C1B19", rough=0.7)
HOLE = mat("WellDark", "#3A3936", rough=1.0)
ORB = mat("HeartOrb", "#F6F0FF", emit="#FFFFFF", strength=4.0)


def height(x, y):
    h = noise.noise(Vector((x * 0.07, y * 0.07, 2.0))) * 0.5
    h *= min(1.0, max(0.0, (abs(x - path_x(y)) - 1.8) / 3.0))
    h += max(0.0, abs(x) - 10.0) ** 1.3 * 0.25
    return h


# ---------------------------------------------------------------- the ground, white

nx, ny = 64, 54
x0, x1, y0, y1 = -28.0, 28.0, 0.01, 47.99
me = bpy.data.meshes.new("Ground")
verts = [(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, 0.0) for j in range(ny + 1) for i in range(nx + 1)]
verts = [(x, y, height(x, y) - (0.45 if 5.5 < y < 12.5 and abs(x) < 9 else 0.0)) for x, y, _ in verts]
faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
me.from_pydata(verts, [], faces)
me.materials.append(SNOW)
ground = bpy.data.objects.new("Ground", me)
scene.collection.objects.link(ground)

# ---------------------------------------------------------------- 1. Le Gué: a pale ford, stepping blocks across

cuboid("Ford", -9, 9, 5.6, 12.4, -0.32, -0.3, WATER, solid=False, only=("+z",))
y = 5.2
while y < 12.9:
    block("Step", (path_x(y), y, -0.32), (0.9, 0.7, 0.36), STONE, rot=(0, 0, rnd.uniform(-0.2, 0.2)), base=True)
    y += 1.05
for x, y in ((-6.5, 6.0), (6.8, 11.5), (-7.4, 10.8)):
    for k in range(7):  # thorns, the game's hazards
        block("Thorn", (x + rnd.uniform(-0.6, 0.6), y + rnd.uniform(-0.6, 0.6), -0.3), (0.12, 0.12, rnd.uniform(0.5, 1.2)), THORN, rot=(rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4), rnd.uniform(0, 3)), base=True)

# ---------------------------------------------------------------- 2. Le Puits: a round well, platforms climbing around it

WX, WY = 5.8, 24.0
for k in range(28):
    a = k / 28 * math.tau
    block("WellStone", (WX + 1.6 * math.cos(a), WY + 1.6 * math.sin(a), height(WX, WY) - 0.1), (0.42, 0.34, 1.05), STONE, rot=(0, 0, a), base=True)
cuboid("WellDark", WX - 1.35, WX + 1.35, WY - 1.35, WY + 1.35, height(WX, WY) + 0.3, height(WX, WY) + 0.32, HOLE, solid=False, only=("+z",))
for x, y in ((8.6, 19.5), (2.6, 29.0)):
    for k in range(6):
        block("Thorn", (x + rnd.uniform(-0.5, 0.5), y + rnd.uniform(-0.5, 0.5), height(x, y) - 0.05), (0.1, 0.1, rnd.uniform(0.5, 1.0)), THORN, rot=(rnd.uniform(-0.4, 0.4), rnd.uniform(-0.4, 0.4), rnd.uniform(0, 3)), base=True)

# ---------------------------------------------------------------- 3. Les Portes: three white arches, then the end

for i, ay in enumerate(DATA["arches"]):
    h = height(0, ay)
    cuboid("ArchPillarL", -2.4, -1.8, ay - 0.3, ay + 0.3, h - 0.1, h + 4.2, WHITE)
    cuboid("ArchPillarR", 1.8, 2.4, ay - 0.3, ay + 0.3, h - 0.1, h + 4.2, WHITE)
    cuboid("ArchLintel", -2.4, 2.4, ay - 0.3, ay + 0.3, h + 4.2, h + 4.75, WHITE, solid=False)
cuboid("EndWall", -9, 9, 47.6, 47.95, -0.5, 8.0, WHITE, solid=False, only=("-y",))
block("OrbPedestal", (0, 46.2, height(0, 46.2) - 0.1), (0.6, 0.6, 1.1), STONE, base=True)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.28, location=(0, 46.2, height(0, 46.2) + 1.35))
bpy.context.active_object.data.materials.append(ORB)
point("OrbLight", (0, 46.2, height(0, 46.2) + 1.35), 40, "#FFFFFF", radius=0.3)

# white trees, a few, to frame the view
for _ in range(26):
    x = rnd.choice((-1, 1)) * rnd.uniform(7.5, 16)
    y = rnd.uniform(2, 46)
    hgt = rnd.uniform(2.5, 5.5)
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=hgt * 0.28, depth=hgt, location=(x, y, height(x, y) + hgt / 2))
    bpy.context.active_object.data.materials.append(WHITE)

# the live platforms are obstacles too, for the walk check
for x, y, z, _ in DATA["platforms"]:
    SOLIDS.append(("Platform", Vector((x - 1.1, y - 0.7, z)), Vector((x + 1.1, y + 0.7, z + 0.3))))

# ---------------------------------------------------------------- light: a soft white day

setup_cycles(scene, exposure=0.4)
bg = scene.world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.85, 0.86, 0.9, 1)
bg.inputs["Strength"].default_value = 0.9
sun = bpy.data.lights.new("Sun", "SUN")
sun.energy = 2.6
sun.angle = math.radians(6)
so = bpy.data.objects.new("Sun", sun)
so.rotation_euler = (math.radians(50), 0, math.radians(35))
scene.collection.objects.link(so)

log("built", len([o for o in scene.objects if o.type == "MESH"]), "meshes")
check_clearance(path)

if MODE == "preview":
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, SLUG + ".blend"))
    plan(scene, path, panels(SLUG), OUT)
    poster(scene, (0.6, 18.0, 1.9), (5.4, 24.0, 2.4), os.path.join(OUT, "poster.png"))
    previews(scene, path, OUT)
else:
    bake_and_export(scene, "ColorGap", OUT, GLB)
log("done")
