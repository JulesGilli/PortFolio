"""
Le musée — monde 01, Hors Antenne, built from the game's own props (their Blender sources).

  blender -b -P tools/musee/hors_antenne.py -- preview C:/Work/_Musee/hors-antenne
  blender -b -P tools/musee/hors_antenne.py -- bake C:/Work/_Musee/hors-antenne public/musee/hors-antenne.glb

preview: checks that the camera walk is clear, renders a top view (plan.png) and ten frames
along the walk (walk_01..10.png), and saves the scene (hors-antenne.blend) for hand edits.
bake: bakes the light into one texture and exports the .glb the site loads.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import (  # noqa: E402
    area,
    bake_and_export,
    check_clearance,
    cuboid,
    load,
    log,
    mat,
    panels,
    place,
    plan,
    point,
    previews,
    poster,
    reset,
    setup_cycles,
    spot,
    walk,
    wall_x,
    wall_y,
    args,
    bbox,
)
import bpy  # noqa: E402

SLUG = "hors-antenne"
MODE, OUT, GLB = args(SLUG)
ART = r"C:/Work/HorsAntenne/Assets/_Project/Art/Models"
scene = reset()


def put(name, x, y, z=0.0, rot=0.0, snap=None, scale=1.0):
    """A prop from the game, placed (see common.place). Folder: Props/<name>/Source~/<name>.blend."""
    path = os.path.join(ART, "Props", name, "Source~", name + ".blend")
    if not os.path.exists(path):
        log("missing prop", name)
        return None, []
    root, meshes = load(path, label=name)
    return place(root, meshes, x, y, z, rot, scale, snap, name)


# ---------------------------------------------------------------- materials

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
REC_RED = mat("RecRed", "#F0463A", emit="#FF4433", strength=6.0)
GRID = mat("GridMetal", "#2E3330")
SHELF = mat("ShelfDark", "#1E2421")
SCREENS = [
    mat("Screen", "#7FA2B8", emit="#9CC3DA", strength=2.2),
    mat("ScreenGreen", "#8FB39A", emit="#A9D9B4", strength=1.8),
    mat("ScreenGrey", "#9AA39C", emit="#C9D1CB", strength=1.4),
    mat("ScreenOff", "#0E1210", rough=0.3),
]


def screen_on(meshes, kind, inset=0.07, top=0.09, bottom=0.12):
    """A lit screen on the front (-Y side) of a monitor that faces -Y, 5 mm proud of it."""
    mn, mx = bbox(meshes)
    cuboid("CrtScreen", mn.x + inset, mx.x - inset, mn.y - 0.008, mn.y - 0.005, mn.z + bottom, mx.z - top, SCREENS[kind], solid=False)


# ---------------------------------------------------------------- 1. the corridor (Y 0 to 14)

W, H = 2.0, 3.0
cuboid("Corridor_Floor", -W, W, 0, 14, -0.1, 0, LINO, only=("+z",))
cuboid("Corridor_Ceiling", -W, W, 0.01, 13.925, H, H + 0.1, CEILING, only=("-z",))
# above the way in: the museum's door is 3.6 m high, the corridor 3 m
cuboid("Corridor_Header", -W - 0.2, W + 0.2, 0.01, 0.26, H + 0.1, 4.2, CONCRETE_DARK)
doors_l = [(3.2, 4.3, 0, 2.15), (9.0, 10.1, 0, 2.15)]
doors_r = [(5.6, 6.7, 0, 2.15), (11.2, 12.3, 0, 2.15)]
wall_x("Corridor_WallL", -W - 0.075, 0.01, 13.925, 0, H, CONCRETE, holes=doors_l, inner="+x")
wall_x("Corridor_WallR", W + 0.075, 0.01, 13.925, 0, H, CONCRETE, holes=doors_r, inner="-x")
# a darker band at the bottom, 1 cm proud of the wall, cut around the doorways
for side, x0, x1, holes in ((-1, -W, -W + 0.01, doors_l), (1, W - 0.01, W, doors_r)):
    y = 0.01
    for ya, yb, *_ in holes + [(13.925, 13.925)]:
        if ya > y:
            cuboid("Corridor_Band", x0, x1, y, ya, 0, 1.0, CONCRETE_DARK, solid=False)
        y = yb
for ya, yb, *_ in doors_l:
    cuboid("Behind", -W - 1.3, -W - 1.15, ya - 0.3, yb + 0.3, 0, H, CONCRETE_DARK, solid=False)
for ya, yb, *_ in doors_r:
    cuboid("Behind", W + 1.15, W + 1.3, ya - 0.3, yb + 0.3, 0, H, CONCRETE_DARK, solid=False)

for i, y in enumerate([1.5, 4.5, 7.5, 10.5, 13.0]):
    lit = i != 3
    cuboid(f"Neon_{i}", -0.6, 0.6, y - 0.15, y + 0.15, H - 0.04, H, NEON if lit else NEON_DIM, solid=False)
    if lit:
        area(f"NeonLight_{i}", (0, y, H - 0.06), (1.2, 0.3), 45)

put("Prop_PlanEvacuation", -W, 1.6, z=1.35, rot=-90, snap="x-")
put("Prop_MemorialInterieur", W, 1.5, rot=90, snap="x+")
put("Prop_Radiateur", W, 3.0, z=0.15, rot=90, snap="x+")
put("Prop_PorteBattant", -W, 3.75, rot=-90, snap="x-")
put("Prop_NoticeBoard", W, 4.75, z=1.15, rot=90, snap="x+")
put("Prop_PorteBattantHublot", W, 6.15, rot=90, snap="x+")
put("Prop_WallClock", -W, 6.6, z=2.15, rot=-90, snap="x-")
put("Prop_FireExtinguisher", -W, 7.4, z=0.53, rot=-90, snap="x-")
put("Prop_PosterFrame", W, 8.6, z=1.1, rot=90, snap="x+")
put("Prop_TrashBin", W, 10.1, rot=90, snap="x+")
put("Prop_WaitingBench", -W, 12.4, rot=-90, snap="x-")
root, meshes = load(os.path.join(ART, "Camcorder", "Source~", "Camcorder.blend"), only="Camcorder", label="Camcorder")
place(root, meshes, -1.72, 12.1, z=0.47, rot=-60, name="Camcorder")
put("Prop_BlocSecours", 0, 13.7, z=2.72, rot=180)
# the black rectangle, standing in the corridor. Nobody put it there.
cuboid("BlackRectangle", 0.62, 1.32, 12.4, 12.42, 0.0, 1.95, BLACK)

# ---------------------------------------------------------------- 2. the studio (Y 14 to 32)

SX, SH = 7.0, 6.0
cuboid("Studio_Floor", -SX, SX, 14, 32, -0.1, 0, STUDIO_FLOOR, only=("+z",))
cuboid("Studio_Ceiling", -SX, SX, 14, 32, SH, SH + 0.1, CEILING, only=("-z",))
wall_y("Studio_Front", 14.0, -SX, SX, 0, SH, CONCRETE_DARK, holes=[(-W, W, 0, H)], inner="+y")
wall_x("Studio_WallL", -SX - 0.2, 14.075, 31.925, 0, SH, DRAPE, t=0.4, inner="+x")  # the curtain, behind the label
wall_x("Studio_WallR", SX + 0.075, 14.075, 31.925, 0, SH, CONCRETE_DARK, inner="-x")
wall_y("Studio_Back", 32.0, -SX, SX, 0, SH, CONCRETE_DARK, holes=[(-4.0, 4.0, 0, 3.2)])
for y in (17.0, 21.0, 25.0, 29.0):
    cuboid("Grid_Y", -SX, SX, y - 0.06, y + 0.06, 5.3, 5.42, GRID, solid=False)
for x in (-4.0, 0.0, 4.0):
    cuboid("Grid_X", x - 0.06, x + 0.06, 14.075, 31.925, 5.42, 5.54, GRID, solid=False)

# the news set, at the back right, facing the way in
put("Prop_NewsBackdrop", 3.9, 28.6, rot=180)
put("Prop_NewsDesk", 3.9, 26.0, rot=180)
put("Prop_AnchorChair", 3.9, 27.25, rot=180)
put("Prop_FloorMonitorStand", 3.9, 24.55)
put("Prop_StudioCamera", 2.3, 21.2, rot=-17)
put("Prop_StudioCamera", 5.6, 21.0, rot=19)
put("Prop_PiedProjecteur", 1.4, 25.2, rot=-65)
put("Prop_PiedProjecteur", 6.5, 24.3, rot=55)
put("Prop_CableRun", 4.4, 22.7)
for i, (x, y) in enumerate(((2.6, 24.0), (5.2, 24.0), (3.9, 29.8))):
    put("Prop_StudioLight", x, y, z=5.3 - 0.76, rot=180)
# backstage, along the curtain on the left
put("Prop_FlightCaseGrand", -6.0, 16.3, rot=90)
put("Prop_FlightCasePetit", -4.9, 15.7, rot=70)
put("Prop_TouretCable", -4.7, 18.6)
put("Prop_EchelleA", -6.4, 20.0, rot=-90)
put("Prop_ChariotTechnique", -6.2, 22.6, rot=-90)
put("Prop_Praticable", -5.6, 30.7)
put("Prop_PiedC", -3.9, 31.0, rot=30)
# Canal Est, over the control-room window
put("Prop_EnseigneCanalEst", 0, 31.92, z=3.5, rot=180, snap="y+")
# light: warm key, cool fill and back light on the desk; a soft wash backstage
# (the stand lamps emit from just in front of their lens, not from inside the housing)
spot("StandL", (1.87, 25.26, 1.98), (3.9, 26.6, 1.2), 1300, "#FFD9A8", angle=38, radius=0.15)
spot("StandR", (6.06, 24.70, 1.99), (3.9, 26.6, 1.2), 800, "#E4ECFF", angle=44, radius=0.15)
spot("GridL", (2.6, 24.0, 4.45), (3.6, 26.4, 0.9), 1400, "#FFE3B5", angle=36, radius=0.12)
spot("GridR", (5.2, 24.0, 4.45), (4.2, 26.4, 0.9), 1000, "#FFEBD0", angle=36, radius=0.12)
spot("GridBack", (3.9, 29.8, 4.45), (3.9, 27.3, 1.4), 1200, "#A9C6FF", angle=40, radius=0.12)
area("Backstage", (-5.0, 23.0, 5.25), (3, 12), 90, "#AFC0B4")
area("StudioAmbient", (0, 23, 5.25), (10, 14), 60, "#9FB0A4")
point("Tally", (2.3, 21.0, 1.75), 3, "#FF4433")

# ---------------------------------------------------------------- 3. the control room (Y 32 to 48)

RX, RH = 4.0, 3.2
cuboid("Regie_Floor", -RX, RX, 32, 47.99, -0.1, 0, CARPET, only=("+z",))
cuboid("Regie_Ceiling", -RX, RX, 32.075, 47.825, RH, RH + 0.1, CEILING, only=("-z",))
wall_x("Regie_WallL", -RX - 0.075, 32.075, 47.825, 0, RH, CONCRETE, inner="+x")
wall_x("Regie_WallR", RX + 0.075, 32.075, 47.825, 0, RH, CONCRETE, inner="-x")
wall_y("Regie_Back", 47.9, -RX - 0.15, RX + 0.15, 0, RH, CONCRETE_DARK, holes=[(-2.0, 2.0, 0, RH)], inner="-y")

put("Prop_RegieConsole", 2.3, 35.0)
put("Prop_FauteuilBureau", 1.8, 36.15, rot=180)
put("Prop_FauteuilBureau", 3.0, 36.35, rot=165)
put("Prop_VcrRack", RX, 39.0, rot=90, snap="x+")
put("Prop_EtagereCassettes", RX, 40.7, rot=90, snap="x+")
put("Prop_BaieTechnique", RX, 42.6, rot=90, snap="x+")
put("Prop_EtagereCassettes", RX, 44.3, rot=90, snap="x+")
put("Prop_TvCart", -3.3, 34.7, rot=-120)
r, m = put("CrtMonitor", -3.3, 34.7, z=0.75, rot=-120)


def crt_wall(xc, y_wall, cols=3, rows=3, seed=0):
    """CRT monitors stacked on a shelf against the back wall, facing the room, each one lit."""
    k = seed
    cuboid("CrtShelf", xc - cols * 0.3, xc + cols * 0.3, y_wall - 0.55, y_wall, 0, 0.75, SHELF)
    for row in range(rows):
        for c in range(cols):
            x = xc + (c - (cols - 1) / 2) * 0.56
            root, meshes = put("CrtMonitor", x, y_wall - 0.02, z=0.75 + row * 0.56, rot=180, snap="y+")
            if meshes:
                screen_on(meshes, (k * 7 + row * 3 + c) % 3)
                k += 1


crt_wall(2.95, 47.825, seed=1)
crt_wall(-2.95, 47.825, seed=2)
for i, y in enumerate([34.5, 38.5, 42.5]):
    cuboid(f"RegieNeon_{i}", -0.6, 0.6, y - 0.15, y + 0.15, RH - 0.04, RH, NEON_DIM, solid=False)
    area(f"RegieLight_{i}", (0, y, RH - 0.06), (1.2, 0.3), 40, "#C7D3C9")
point("ConsoleGlow", (2.3, 34.6, 1.3), 60, "#9CC3DA", radius=0.6)
point("BankGlowL", (-2.9, 46.6, 1.4), 70, "#A9D9B4", radius=0.8)
point("BankGlowR", (2.9, 46.6, 1.4), 70, "#9CC3DA", radius=0.8)
cuboid("Rec", -RX + 0.005, -RX + 0.025, 37.0, 37.08, 2.4, 2.48, REC_RED, solid=False)

# ---------------------------------------------------------------- go

setup_cycles(scene, exposure=1.3)
scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.002, 0.003, 0.002, 1)
path = walk(SLUG, "feel")
log("built", len([o for o in scene.objects if o.type == "MESH"]), "meshes")
check_clearance(path)

if MODE == "preview":
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, SLUG + ".blend"))
    plan(scene, path, panels(SLUG), OUT)
    # the picture of the museum in the site's menu: the news set, seen from the studio door
    poster(scene, (0.3, 16.2, 1.7), (3.6, 26.0, 1.5), os.path.join(OUT, "poster.png"))
    previews(scene, path, OUT)
else:
    bake_and_export(scene, "HorsAntenne", OUT, GLB)
log("done")
