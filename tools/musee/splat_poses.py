"""
The game's camera poses (poses.txt, written by its -splat capture mode) to a transforms.json
(nerfstudio / instant-ngp format) in the museum's own coordinates, so the trained splat drops
into the site's world without any further transform.

  python tools/musee/splat_poses.py C:/Work/_Musee/feel-splat

Unity is left-handed (x east, y up, z north); the museum, like three.js, is right-handed with the
world's door at the origin, x to the right of the walk, y up and the walk going toward -z.
Also prints the eye height above the museum floor, to set the walk's heights in paths.json.
"""

import json
import math
import os
import statistics
import sys


def qrot(q, v):
    x, y, z, w = q
    # v' = q v q*, for a unit quaternion
    tx, ty, tz = 2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])
    return (v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx))


def main():
    root = sys.argv[1]
    o = json.load(open(os.path.join(root, "origin.json")))
    h = math.radians(o["heading"])
    ox, oz = o["origin"]
    # physical, right-handed: W = (X, Y, -Z) of Unity
    right_w = (math.cos(h), 0.0, math.sin(h))
    fwd_w = (math.sin(h), 0.0, -math.cos(h))

    def to_museum(v):
        """A Unity direction to the museum's (three.js) axes."""
        w = (v[0], v[1], -v[2])
        return (sum(w[i] * right_w[i] for i in range(3)), w[1], -sum(w[i] * fwd_w[i] for i in range(3)))

    rows = []
    for line in open(os.path.join(root, "poses.txt"), encoding="utf-8"):
        p = line.split()
        if len(p) < 11:
            continue
        rows.append((p[0], [float(x) for x in p[1:4]], [float(x) for x in p[4:8]], float(p[8]), int(p[9]), int(p[10])))
    if not rows:
        sys.exit("no poses")

    # the museum's floor: the eye heights near the door, minus the eye's height above the feet
    def along(pos):
        return to_museum((pos[0] - ox, 0.0, pos[2] - oz))[2]

    near = [pos[1] for _, pos, *_ in rows if -6 < along(pos) < 6]
    eye = 1.65
    floor = statistics.median(near) - eye

    frames = []
    dets = []
    for name, pos, q, fov, w, hgt in rows:
        rel = (pos[0] - ox, pos[1] - floor, pos[2] - oz)
        t = to_museum(rel)
        r = to_museum(qrot(q, (1, 0, 0)))
        u = to_museum(qrot(q, (0, 1, 0)))
        f = to_museum(qrot(q, (0, 0, 1)))
        back = (-f[0], -f[1], -f[2])
        m = [[r[0], u[0], back[0], t[0]], [r[1], u[1], back[1], t[1]], [r[2], u[2], back[2], t[2]], [0, 0, 0, 1]]
        dets.append(r[0] * (u[1] * back[2] - u[2] * back[1]) - u[0] * (r[1] * back[2] - r[2] * back[1]) + back[0] * (r[1] * u[2] - r[2] * u[1]))
        ext = "png" if os.path.exists(os.path.join(root, "images", name + ".png")) else "jpg"
        frames.append({"file_path": f"images/{name}.{ext}", "transform_matrix": m})

    _, _, _, fov, w, hgt = rows[0]
    fl = (hgt / 2) / math.tan(math.radians(fov) / 2)
    out = {
        "camera_angle_x": 2 * math.atan(w / 2 / fl),
        "fl_x": fl, "fl_y": fl, "cx": w / 2, "cy": hgt / 2, "w": w, "h": hgt,
        "camera_model": "OPENCV", "k1": 0, "k2": 0, "p1": 0, "p2": 0,
        "frames": frames,
    }
    # a start for the splats: the surfaces the capture's rays met (points.txt, game coordinates and colours),
    # else a random cloud over the ground and the air around the walk (the sky is not learnt, it is masked)
    import random
    import struct

    rnd = random.Random(7)
    src = os.path.join(root, "points.txt")
    pts = []
    if os.path.exists(src):
        for line in open(src, encoding="utf-8"):
            p = line.split()
            if len(p) < 6:
                continue
            x, y, z = to_museum((float(p[0]) - ox, float(p[1]) - floor, float(p[2]) - oz))
            pts.append((x, y, z, int(p[3]), int(p[4]), int(p[5])))
    else:
        pts = [(rnd.uniform(-35, 35), rnd.uniform(-0.4, 0.4), -rnd.uniform(-12, 62), 140, 115, 90) for _ in range(60000)]
        pts += [(rnd.uniform(-45, 45), rnd.uniform(0, 14), -rnd.uniform(-12, 70), 140, 115, 90) for _ in range(40000)]
    with open(os.path.join(root, "points.ply"), "wb") as fp:
        header = ["ply", "format binary_little_endian 1.0", f"element vertex {len(pts)}", "property float x", "property float y", "property float z"]
        header += ["property uchar red", "property uchar green", "property uchar blue", "end_header"]
        fp.write(("\n".join(header) + "\n").encode())
        rec = struct.Struct("<fffBBB")
        fp.write(b"".join(rec.pack(*p) for p in pts))
    print(f"{len(pts)} start points ({'from the game' if os.path.exists(src) else 'random'})")
    out["ply_file_path"] = "points.ply"
    json.dump(out, open(os.path.join(root, "transforms.json"), "w"), indent=1)
    print(f"{len(frames)} frames, fov {fov:.2f} (vertical), focal {fl:.1f} px, det {min(dets):.4f}..{max(dets):.4f}")
    print(f"museum floor at game y {floor:.3f}; eye height in the museum {eye:.2f} m")


if __name__ == "__main__":
    main()
