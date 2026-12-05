"""
Views for a Gaussian-splat capture of one museum world, inside the game itself.

The museum's walk (src/musee/paths.json, Blender coordinates: x right, y forward from the
world's door, z up) is laid into the game's world at an origin and a heading, then sampled:
every 0.4 m, a few lateral offsets and a fan of headings around where the visitor looks.

  python tools/musee/splat_views.py feel -42.48 -3177.26 250 17.6 C:/Work/_Musee/feel-splat/views.txt

Writes the file the game's capture mode reads (-splat): a header, then `name x z yaw pitch`
(game coordinates, yaw 0 north and 90 east, pitch positive up). origin.json beside it keeps
the origin and heading, for the conversion of the poses (splat_poses.py).
"""

import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PATHS = json.load(open(os.path.join(HERE, "..", "..", "src", "musee", "paths.json"), encoding="utf-8"))


def catmull(points, steps):
    """Centripetal Catmull-Rom (same curve as THREE.CatmullRomCurve3 'centripetal')."""
    out = []
    n = len(points)
    sub = lambda a, b: [a[i] - b[i] for i in range(3)]
    add = lambda a, b: [a[i] + b[i] for i in range(3)]
    d4 = lambda a, b: sum((a[i] - b[i]) ** 2 for i in range(3)) ** 0.25
    for s in range(n - 1):
        p1, p2 = points[s], points[s + 1]
        p0 = points[s - 1] if s > 0 else add(p1, sub(p1, p2))
        p3 = points[s + 2] if s + 2 < n else add(p2, sub(p2, p1))
        dt0, dt1, dt2 = d4(p0, p1), d4(p1, p2), d4(p2, p3)
        dt1 = dt1 if dt1 > 1e-4 else 1.0
        dt0 = dt0 if dt0 > 1e-4 else dt1
        dt2 = dt2 if dt2 > 1e-4 else dt1
        coef = []
        for k in range(3):
            x0, x1, x2, x3 = p0[k], p1[k], p2[k], p3[k]
            t1 = ((x1 - x0) / dt0 - (x2 - x0) / (dt0 + dt1) + (x2 - x1) / dt1) * dt1
            t2 = ((x2 - x1) / dt1 - (x3 - x1) / (dt1 + dt2) + (x3 - x2) / dt2) * dt1
            coef.append((x1, t1, -3 * x1 + 3 * x2 - 2 * t1 - t2, 2 * x1 - 2 * x2 + t1 + t2))
        for i in range(steps):
            t = i / steps
            out.append([c0 + c1 * t + c2 * t * t + c3 * t * t * t for c0, c1, c2, c3 in coef])
    out.append(list(points[-1]))
    return out


def main():
    slug, ox, oz, heading, hour, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5]), sys.argv[6]
    # optional: the pictures' size (default 1600x900), and how near the sky leaves the world to the splat: short of
    # the capture's near world (Feel 250 m: 200; Hors Antenne 150: 110; Color GAP 200: 150)
    size = sys.argv[7] if len(sys.argv) > 7 else "1600x900"
    mask = float(sys.argv[8]) if len(sys.argv) > 8 else 200.0
    width, height = (int(v) for v in size.split("x"))
    keys = PATHS[slug]["keys"]
    # a little before the door and a little past the last key, so the edges of the walk are covered
    pos = [[0, -3, 1.65]] + [k[0] for k in keys] + [[0, 52, 1.65]]
    aim = [[0, 10, 1.7]] + [k[1] for k in keys] + [[0, 64, 1.7]]
    P, A = catmull(pos, 60), catmull(aim, 60)

    h = math.radians(heading)
    f = (math.sin(h), math.cos(h))  # game (x, z) of the museum's forward
    r = (math.cos(h), -math.sin(h))  # and of its right

    def game(x, y):
        return ox + r[0] * x + f[0] * y, oz + r[1] * x + f[1] * y

    def yaw_pitch(dx, dy, dz):
        wx, wz = r[0] * dx + f[0] * dy, r[1] * dx + f[1] * dy
        return math.degrees(math.atan2(wx, wz)) % 360, math.degrees(math.atan2(dz, math.hypot(dx, dy)))

    sx, sz = game(0, 24)  # the sky is taken from the middle of the walk
    # the sky's views at 2048 px (a 4096 panorama, as sharp as a desktop screen), the near world left out of it short
    # of the splat's reach, so the two overlap instead of leaving a ring that neither holds
    lines = ["heure %.2f largeur %d hauteur %d ciel %.3f %.3f face 2048 masque %g" % (hour, width, height, sx, sz, mask)]
    last = None
    station = 0
    for p, a in zip(P, A):
        if last is not None and math.dist(p[:2], last[:2]) < 0.4:
            continue
        last = p
        yaw0, pitch0 = yaw_pitch(a[0] - p[0], a[1] - p[1], a[2] - p[2])
        side = (-1.0, 0.0, 1.0)[station % 3]
        fan = [-60, -30, 0, 30, 60] + ([-100, 100, 150, -150] if station % 4 == 0 else [])
        gx, gz = game(p[0] + side, p[1])
        for j, dyaw in enumerate(fan):
            for k, dp in enumerate((-8, 5)):
                lines.append("s%03d_%02d%d %.3f %.3f %.2f %.2f" % (station, j, k, gx, gz, (yaw0 + dyaw) % 360, pitch0 + dp))
        station += 1
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8").write("\n".join(lines) + "\n")
    json.dump({"slug": slug, "origin": [ox, oz], "heading": heading, "hour": hour}, open(os.path.join(os.path.dirname(out), "origin.json"), "w"))
    print(f"{len(lines) - 1} views, {station} stations -> {out}")


if __name__ == "__main__":
    main()
