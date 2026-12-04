"""
The game's sky, captured in overlapping views (sky/*.png + sky/poses.txt), turned into one
equirectangular picture in the museum's axes, for the site to draw behind a splat world
(three.js EquirectangularReflectionMapping).

The views' alpha is 0 on the near world (closer than the capture's 250 m): the splat holds it, so it is
left out here, and the holes it leaves are filled from the sky next to them (the splat covers them).

  blender -b --factory-startup -P tools/musee/splat_sky.py -- C:/Work/_Musee/feel-splat2 public/musee/feel-sky.jpg
"""

import json
import math
import os
import sys

import bpy
import numpy as np

args = sys.argv[sys.argv.index("--") + 1 :]
root, out = args[:2]
# where the ground as the views saw it stops filling the holes: fully up to LO degrees, fading out at HI.
# An open landscape climbs to its hills (6 16); a place with buildings close by keeps under the horizon (-3 0).
FADE_LO, FADE_HI = (float(args[2]), float(args[3])) if len(args) >= 4 else (6.0, 16.0)
o = json.load(open(os.path.join(root, "origin.json")))
h = math.radians(o["heading"])
right_w = np.array([math.cos(h), 0.0, math.sin(h)])
fwd_w = np.array([math.sin(h), 0.0, -math.cos(h)])
W, H = 2048, 1024

# a direction for every pixel of the output, in three.js axes (u: atan2(z, x), v: asin(y))
u = (np.arange(W) + 0.5) / W
v = (np.arange(H) + 0.5) / H  # row 0 at the bottom, as Blender stores images
uu, vv = np.meshgrid(u, v)
theta = (uu - 0.5) * 2 * math.pi
phi = (vv - 0.5) * math.pi
d3 = np.stack([np.cos(theta) * np.cos(phi), np.sin(phi), np.sin(theta) * np.cos(phi)], axis=-1)
# three -> museum (right, up, forward = -z) -> physical world W -> Unity (x, y, -z)
w = d3[..., 0:1] * right_w + d3[..., 1:2] * np.array([0.0, 1.0, 0.0]) + (-d3[..., 2:3]) * fwd_w
du = np.stack([w[..., 0], w[..., 1], -w[..., 2]], axis=-1)


def inv_rotate(q, d):
    """d (..., 3) into the camera's frame: q^-1 d q, q = (x, y, z, w)."""
    x, y, z, s = q
    qv = np.array([-x, -y, -z])
    t = 2 * np.cross(qv, d)
    return d + s * t + np.cross(qv, t)


# every view adds its colour where it sees, weighted by how close to its centre the pixel is: the views
# overlap, so the seams (the sun's halo differs with the framing) melt into each other
acc = np.zeros((H, W, 3), dtype=np.float64)
wsum = np.zeros((H, W), dtype=np.float64)
# the same with the near world in, for the ground under the horizon (see below)
acc_all = np.zeros((H, W, 3), dtype=np.float64)
wsum_all = np.zeros((H, W), dtype=np.float64)
for line in open(os.path.join(root, "sky", "poses.txt"), encoding="utf-8"):
    p = line.split()
    name, q = p[0], [float(x) for x in p[4:8]]
    # the field of view the game really drew with (it sets its own every frame), the views being square
    half = math.tan(math.radians(float(p[8])) / 2) if len(p) > 8 else 1.0
    path = os.path.join(root, "sky", name + ".png")
    face = bpy.data.images.load(path if os.path.exists(path) else path[:-4] + ".jpg")
    fw, fh = face.size
    px = np.empty(fw * fh * 4, dtype=np.float32)
    face.pixels.foreach_get(px)
    px = px.reshape(fh, fw, 4)  # row 0 at the bottom
    dc = inv_rotate(q, du)
    zc = dc[..., 2]
    with np.errstate(divide="ignore", invalid="ignore"):
        sx, sy = dc[..., 0] / zc / half, dc[..., 1] / zc / half
    seen = (zc > 0) & (np.abs(sx) <= 1.0) & (np.abs(sy) <= 1.0)
    edge = np.clip(1.0 - np.maximum(np.abs(sx), np.abs(sy)), 0.0, 1.0)  # 1 at the centre, 0 at the frame
    col = np.clip(((sx * 0.5 + 0.5) * (fw - 1)).round(), 0, fw - 1).astype(int)
    row = np.clip(((sy * 0.5 + 0.5) * (fh - 1)).round(), 0, fh - 1).astype(int)
    col = np.where(seen, col, 0)
    row = np.where(seen, row, 0)
    wgt = np.where(seen, (edge ** 4 + 1e-12) * px[row, col, 3], 0.0)
    acc += px[row, col, :3] * wgt[..., None]
    wsum += wgt
    w_all = np.where(seen, edge ** 4 + 1e-12, 0.0)
    acc_all += px[row, col, :3] * w_all[..., None]
    wsum_all += w_all
    print("view", name, int(seen.sum()), "pixels", flush=True)
img = acc / np.maximum(wsum, 1e-9)[..., None]
img_all = acc_all / np.maximum(wsum_all, 1e-9)[..., None]

# the holes (the near world everywhere it was seen). The sky changes with height, not along a row: a hole
# takes the sky on either side of it in its own row (round the horizon), and only the rows with nothing
# left in them (under the horizon, all ground) take the nearest row that has some, softened along the row.
valid = wsum > 1e-9
# the edge of the near world is mixed with it (antialiasing): a few pixels of it count as hole too
for _ in range(4):
    valid = valid & np.roll(valid, 1, axis=1) & np.roll(valid, -1, axis=1)
    valid[1:] &= valid[:-1].copy()
    valid[:-1] &= valid[1:].copy()
# under the horizon the holes are ground: they take the ground as the views saw it (a little out of place, seen
# from here, but only where the splat leaves a gap, far away). Above it, near things would show twice: the sky.
# (and a little above it, fading out between 6 and 16 degrees: the ground climbs toward far hills, the tops of
# far trees thin into the sky instead of ending on a straight line)
ang = (np.arange(H) + 0.5) / H * 180.0 - 90.0
keep = np.clip((FADE_HI - ang) / max(FADE_HI - FADE_LO, 1e-3), 0.0, 1.0)[:, None]
hole = ~valid & (wsum_all > 1e-9)
below = hole & (keep > 0.999)
fade = hole & (keep > 0.0) & ~below
img = np.where(below[..., None], img_all, img)
valid = valid | below
xs = np.arange(W, dtype=np.float64)
has = valid.any(axis=1)
for r in np.nonzero(has)[0]:
    v = np.nonzero(valid[r])[0]
    if len(v) == W:
        continue
    for c in range(3):
        img[r, :, c] = np.where(valid[r], img[r, :, c], np.interp(xs, v.astype(np.float64), img[r, v, c], period=W))
rows_ok = np.nonzero(has)[0]
if len(rows_ok) and len(rows_ok) < H:
    k = 81
    for r in np.nonzero(~has)[0]:
        src = rows_ok[np.argmin(np.abs(rows_ok - r))]
        line = img[src]
        pad = np.concatenate([line[-k:], line, line[:k]], axis=0)
        cs = np.concatenate([np.zeros((1, 3)), np.cumsum(pad, axis=0)], axis=0)
        img[r] = (cs[2 * k + 1 :][:W] - cs[:W]) / (2 * k + 1)
img = np.where(fade[..., None], keep[..., None] * img_all + (1.0 - keep[..., None]) * img, img)
img = img.astype(np.float32)
print("holes filled:", int((~valid).sum()), "pixels", flush=True)

outimg = bpy.data.images.new("Sky", W, H, alpha=False)
rgba = np.ones((H, W, 4), dtype=np.float32)
rgba[..., :3] = img
outimg.pixels.foreach_set(rgba.ravel())
outimg.filepath_raw = out
outimg.file_format = "JPEG"
bpy.context.scene.render.image_settings.quality = 90
outimg.save()
print("sky ->", out)
