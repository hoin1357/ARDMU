"""Solid outlines of the observed decals on the canopy, lounge and lobby map.

Each path uses scaled integer coordinates, hole starts and a front cap
triangulation. The source aspect and the transparent gaps around the printing
are retained. No backing plate, photograph or image material is used.
"""
import json
from functools import lru_cache
from pathlib import Path


@lru_cache(maxsize=1)
def outlines():
    path = Path(__file__).with_name("survey_assets") / "emblem_meshes.json"
    return json.loads(path.read_text(encoding="utf8"))


def emblem(s, key, u, v, z, w, h, normal, kind):
    data = outlines()[kind]
    sx, sy = data["size"]
    nx, ny = normal
    mat = "vinyl_white" if kind == "canopy_print" else "black"
    # The two vinyl prints on glass/metal stand just proud of the surface.
    depth = .0025 if kind == "lounge_logo" else .0008
    vertices, faces, uvs = s.parts[(key, mat, None)]

    def face(indices):
        faces.append(indices)
        uvs.extend([(0.0, 0.0)] * len(indices))

    for coordinates, holes, triangles in data["paths"]:
        start = len(vertices)
        count = len(coordinates) // 2
        if not triangles:
            continue
        for front in (.001, .001 + depth):
            for x, y in zip(coordinates[::2], coordinates[1::2]):
                across = (x / sx - .5) * w
                vertices.append(s.world(u - ny * across + nx * front,
                                        v + nx * across + ny * front,
                                        z + h * y / sy))
        cap = start + count
        for a, b, c in zip(triangles[::3], triangles[1::3], triangles[2::3]):
            face((cap + a, cap + b, cap + c))
            face((start + c, start + b, start + a))
        # Outer paths run counter-clockwise and holes clockwise as seen from
        # the front, so the same winding gives both sorts outward-facing rims.
        rings = [0, *holes, count]
        for a, b in zip(rings, rings[1:]):
            for i in range(a, b):
                j = a if i + 1 == b else i + 1
                face((start + i, start + j, cap + j, cap + i))
