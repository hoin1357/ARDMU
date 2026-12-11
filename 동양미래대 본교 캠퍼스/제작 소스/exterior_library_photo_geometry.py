"""Local, metre-based photo corrections to the library's shared exteriors.

No shell move or material change. The original courtyard sources, not the
parking shelter or an interior model, determine the geometry to retouch.
"""
import math
from collections import Counter

import bpy
from mathutils import Vector


LINK_PROOF = "현장 사진 27·28 · 광장에서 본 연결부 외벽 (비례 추정)"
COURT_PROOF = "현장 사진 89 + 도서관 등록 사진 03·33 · 한볕뜰 (형상 확인, 실측 아님)"
POST_NAME = "한볕뜰 · 쉼터 열린 기둥열"
TABLE_NAMES = tuple(f"한볕뜰 · 차양 밑 탁자 {i}" for i in range(1, 5))


def selected(root, name):
    return next((o for o in root.children_recursive if o.name == name and o.type == "MESH"), None)


def align_link_glazing(root):
    """Move only the two glazing rails and the thin panes' four matching edges."""
    rail = selected(root, "광장 면 상부 가로틀")
    panes = selected(root, "광장 북향 고정 유리")
    if rail is None and panes is None:
        return False
    if rail is None or panes is None:
        raise ValueError("Incomplete courtyard-side LIB/HQ glazing")

    # Relative to the preserved cap and sill: upper panes each occupy
    # approximately one sixth of the glazed height in both field views.
    changes = (
        (rail, {15.021: .15, 15.079: .15, 15.541: .17, 15.599: .17}, ()),
        (panes, {15.038: .15, 15.062: .15, 15.558: .17, 15.582: .17}, (13.032, 16.248)),
    )
    prepared = []
    for o, offsets, fixed in changes:
        points = [o.matrix_world @ v.co for v in o.data.vertices]
        levels = {round(p.z, 3) for p in points}
        old = set(offsets) | set(fixed)
        new = {round(z + dz, 3) for z, dz in offsets.items()} | set(fixed)
        if levels == new:
            continue
        if (levels != old or len(o.data.polygons) != (12 if o == rail else 90)
                or any(not (36.84 < p.x < 44.68 and 27.12 < p.y < 27.23) for p in points)):
            raise ValueError(f"Unexpected courtyard-side glazing geometry: {o.name}")
        prepared.append((o, offsets, points))
    for o, offsets, points in prepared:
        if o.data.users > 1:
            o.data = o.data.copy()
        local = o.matrix_world.inverted_safe()
        for v, p in zip(o.data.vertices, points):
            dz = offsets.get(round(p.z, 3))
            if dz is not None:
                p.z += dz
                v.co = local @ p
        o.data.update()
        o["외부 형상 확인 근거"] = LINK_PROOF
    return bool(prepared)


def prism(ring, z0, z1, side, top):
    bottom = [(*p, z0) for p in ring]
    upper = [(*p, z1) for p in ring]
    yield (upper, top)
    yield (bottom[::-1], side)  # bottom faces also define the exterior post's walk collision
    for i, a in enumerate(bottom):
        j = (i + 1) % len(ring)
        yield ([a, bottom[j], upper[j], upper[i]], side)


def replace_surface(obj, prefix_faces, new_faces):
    """Replace one portion of a batch. Kept faces keep exact local coordinates, UV and slot."""
    old = obj.data
    old_uv = old.uv_layers.active
    inverse = obj.matrix_world.inverted_safe()
    verts, faces, slots, uvs = [], [], [], []

    def write(points, uv, mat):
        first = len(verts)
        verts.extend(tuple(p) for p in points)
        faces.append(tuple(range(first, first + len(points))))
        slots.append(mat)
        uvs.extend(uv)

    for p in old.polygons[prefix_faces:]:
        write([old.vertices[j].co for j in p.vertices],
              [tuple(old_uv.data[j].uv) if old_uv else (0., 0.) for j in p.loop_indices],
              p.material_index)

    for points, mat in new_faces:
        points = list(map(Vector, points))
        normal = (points[1] - points[0]).cross(points[2] - points[0])
        axis = max(range(3), key=lambda i: abs(normal[i]))
        write([inverse @ p for p in points],
              [((p.y if axis == 0 else p.x)*2, (p.y if axis == 2 else p.z)*2) for p in points], mat)

    mesh = bpy.data.meshes.new(old.name + " · 현장 형상")
    mesh.from_pydata(verts, [], faces)
    for m in old.materials:
        mesh.materials.append(m)
    mesh.polygons.foreach_set("material_index", slots)
    uv = mesh.uv_layers.new(name=old_uv.name if old_uv else "좌표")
    uv.data.foreach_set("uv", [x for pair in uvs for x in pair])
    mesh.update()
    if mesh.validate(verbose=False, clean_customdata=False):
        raise ValueError(f"Invalid library mesh after local correction: {obj.name}")
    obj.data = mesh
    obj["외부 형상 확인 근거"] = COURT_PROOF


def refit_hanbyeot(root):
    posts = selected(root, POST_NAME)
    changed = []
    if posts and not posts.get("외부 형상 확인 근거"):
        pol = posts.data.polygons
        # The legacy batch is ten positioned 12-sided tubes. Keep all centers,
        # 94 mm outer width, bottom/top levels and existing material slots.
        if len(pol) != 140 or Counter(p.loop_total for p in pol) != {12: 20, 4: 120}:
            raise ValueError("Unexpected Hanbyeot courtyard post batch")
        faces = []
        for i in range(0, 140, 14):
            base, top = pol[i], pol[i+1]
            ray = [posts.matrix_world @ posts.data.vertices[v].co for v in base.vertices]
            cap = [posts.matrix_world @ posts.data.vertices[v].co for v in top.vertices]
            x, y, z = (sum(p[k] for p in ray)/12 for k in range(3))
            high = sum(p.z for p in cap)/12
            w = (max(p.x for p in ray)-min(p.x for p in ray))/2
            d = (max(p.y for p in ray)-min(p.y for p in ray))/2
            if not (.046 < min(w, d) <= max(w, d) < .048 and 3.15 < high-z < 3.19):
                raise ValueError("Unexpected Hanbyeot courtyard post size")
            ring = [(x-w,y-d),(x+w,y-d),(x+w,y+d),(x-w,y+d)]
            faces.extend(prism(ring, z, high, base.material_index, top.material_index))
        replace_surface(posts, 140, faces)
        changed.append(posts.name)

    # The indoor shelf group, chairs, other tables, desk and dome are not
    # touched. The round tops here keep their four modelled locations and legs.
    for name in TABLE_NAMES:
        o = selected(root, name)
        if o is None or o.get("외부 형상 확인 근거"):
            continue
        pol = o.data.polygons
        if len(pol) != 45 or tuple(p.loop_total for p in pol[:5]) != (4,4,4,4,4):
            raise ValueError(f"Unexpected Hanbyeot tabletop topology: {o.name}")
        pts = [o.matrix_world @ o.data.vertices[v].co for p in pol[:5] for v in p.vertices]
        lo, hi = ([f(p[k] for p in pts) for k in range(3)] for f in (min,max))
        if any(abs(hi[k] - lo[k] - original) > .002 for k, original in enumerate((.74,.64,.029))):
            raise ValueError(f"Unexpected Hanbyeot tabletop size: {o.name}")
        x, y = [(lo[k]+hi[k])/2 for k in range(2)]
        r = .365  # similar visible span; includes the existing four upper leg joints
        ring = [(x + r*math.cos(i*math.tau/24), y + r*math.sin(i*math.tau/24)) for i in range(24)]
        replace_surface(o, 5, prism(ring, lo[2], hi[2], pol[1].material_index, pol[0].material_index))
        changed.append(name)
    return changed
