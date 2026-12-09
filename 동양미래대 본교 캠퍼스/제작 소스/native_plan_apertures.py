"""Open the existing campus skins at the surveyed public plan thresholds."""
import math

import bmesh
import bpy
from mathutils import Vector

from survey_facade_doors import cut_prism


def _frame(floors, floor, u, v):
    reg = floors[floor]
    x, y, z = reg["origin"]
    c, s = math.cos(reg["angle"]), math.sin(reg["angle"])
    return (x + u*c - v*s, y + u*s + v*c, z)


def _exterior(obj):
    return (obj.type == "MESH" and not obj.get("campus_plan_floor")
            and not obj.get("campus_plan_photo") and not obj.get("survey_level")
            and not obj.get("campus_room") and not obj.get("survey_door_key")
            and "외부 출입문 h" not in obj.get("부위", "")
            and obj.get("component_role") != "door_leaf")


def _move_frame(root, key, delta):
    """Carry surveyed hinges along with their glass, fittings and fixed stiles."""
    for obj in root.children_recursive:
        if obj.type != "MESH" or obj.get("survey_level"):
            continue
        if obj.get("survey_door_key") != key and ("외부 출입문 "+key+" ") not in obj.get("부위", ""):
            continue
        if obj.get("plan_frame_relocated"):
            continue
        matrix = obj.matrix_world.copy()
        matrix.translation += delta
        obj.matrix_world = matrix
        if "survey_door_pivot" in obj:
            x, z, sy = obj["survey_door_pivot"]
            obj["survey_door_pivot"] = [x + delta.x, z + delta.z, sy - delta.y]
        obj["plan_frame_relocated"] = True


def _restore_relocated_skin(obj, base, tangent, span, bottom, top):
    """Rebuild a previously cut quad from its surviving corners and UVs."""
    bm = bmesh.new()
    try:
        bm.from_mesh(obj.data)
        by_depth = {}
        inward = Vector((-tangent.y, tangent.x, 0))
        for vertex in bm.verts:
            step = obj.matrix_world @ vertex.co - base
            u = step.dot(tangent)
            if abs(abs(u) - span) > .003 or min(abs(step.z-bottom), abs(step.z-top)) > .003:
                continue
            depth = round(step.dot(inward), 3)
            if abs(depth) > .4:
                continue
            by_depth.setdefault(depth, {})[(u>0, abs(step.z-top)<.003)] = vertex
        restored = 0
        for corners in by_depth.values():
            if len(corners) != 4:
                continue
            verts = [corners[k] for k in ((False,False),(True,False),(True,True),(False,True))]
            if bm.faces.get(verts):
                continue
            # Reuse loop coordinates from the adjacent coplanar skin, including
            # the UV2 layer where the source has baked material detail.
            local_normal = obj.matrix_world.to_3x3().transposed() @ inward
            neighbor = max(verts[0].link_faces, key=lambda f:abs(f.normal.dot(local_normal)))
            normal = neighbor.normal.copy()
            uvs = []
            for v in verts:
                loop = max(v.link_loops, key=lambda l:l.face.normal.dot(normal))
                uvs.append({layer:loop[layer].uv.copy() for layer in bm.loops.layers.uv.values()})
            face = bm.faces.new(verts)
            face.material_index = neighbor.material_index
            for loop, values in zip(face.loops, uvs):
                for layer, uv in values.items():
                    loop[layer].uv = uv
            face.normal_update()
            if face.normal.dot(normal)<0:
                face.normal_flip()
            restored += 1
        if restored:
            if obj.data.users>1:
                obj.data=obj.data.copy()
            bm.to_mesh(obj.data)
            obj.data.update()
    finally:
        bm.free()


def _grade_low_paving(obj, landings):
    """Blend the low-resolution exterior terrain into the registered floor levels."""
    world = obj.matrix_world
    inverse = world.inverted()
    bm = bmesh.new()
    try:
        bm.from_mesh(obj.data)
        for x0, y0, x1, y1, margin, target in landings:
            def near(p):
                return x0-margin-.01 <= p.x <= x1+margin+.01 and y0-margin-.01 <= p.y <= y1+margin+.01

            # Restrict the bisects to faces meeting the landing. This preserves
            # the survey UVs and the remote triangles of the shared DEM mesh.
            def faces_in_box():
                result = []
                for face in bm.faces:
                    pts = [world @ v.co for v in face.verts]
                    if (min(p.x for p in pts)<=x1+margin and max(p.x for p in pts)>=x0-margin
                            and min(p.y for p in pts)<=y1+margin and max(p.y for p in pts)>=y0-margin
                            and min(p.z for p in pts)<1.5):
                        result.append(face)
                return result
            faces = faces_in_box()
            if not faces:
                continue
            for axis, cuts in ((0,(x0-margin,x0,x1,x1+margin)),(1,(y0-margin,y0,y1,y1+margin))):
                for boundary in cuts:
                    crossing = [f for f in faces if (min((world @ v.co)[axis] for v in f.verts)<boundary-.0001
                                                     and max((world @ v.co)[axis] for v in f.verts)>boundary+.0001)]
                    if not crossing:
                        continue
                    geom=set(crossing)
                    for f in crossing:
                        geom.update(f.verts)
                        geom.update(f.edges)
                    point = Vector((0,0,0)); point[axis] = boundary
                    normal = Vector((0,0,0)); normal[axis] = 1
                    bmesh.ops.bisect_plane(bm, geom=list(geom), dist=.00002,
                        plane_co=inverse @ point, plane_no=world.to_3x3().transposed() @ normal)
                    faces = faces_in_box()
            for v in bm.verts:
                p=world @ v.co
                if not near(p) or p.z <= target or p.z>=1.5:
                    continue
                gap=max(0,x0-p.x,p.x-x1,y0-p.y,p.y-y1)
                weight=max(0,1-gap/margin)
                p.z += (target-p.z)*weight
                v.co=inverse @ p
        if obj.data.users>1:
            obj.data=obj.data.copy()
        bm.to_mesh(obj.data)
        obj.data.update()
    finally:
        bm.free()


def drawn_facade_apertures(manifest):
    """Exterior banks whose original skin had no separately movable leaves."""
    for i, x in enumerate((39.188, 42.33)):
        yield f"hq1-link-{i+1}", "LINK", (x, 10.98, .03), (0, -1), 1.94, (-.4, .35)
    yield "hq1-south", "HQ", (50.029, 7.05, .03), (0, -1), 2.72, (-.55, .55)
    yield "lib1-terrace", "LIB", (27.410, -.834, .03), (0, -1), 2.16, (-.55, .55)
    for index in (1, 2):
        d = manifest["4h-1f"]["portals"][index]
        center = _frame(manifest, "4h-1f", d["x"], d["y"])
        yield f"h4-field-{index}", "H4", center, (-1, 0), d["w"]-.04, (-.50, .55)
    d = manifest["6h-1f"]["portals"][0]
    a = manifest["6h-1f"]["angle"]
    yield ("h6-east", "H6", _frame(manifest, "6h-1f", d["x"], d["y"]),
           (math.cos(a), math.sin(a)), d["w"], (-2.05, .48))


def open_plan_entrance_shells(roots, manifest):
    """Carve only the public door box in each legacy wall, preserving its UVs.

    Coordinates below are Blender east, north and elevation. Cardinal normals
    point outwards. Drawn passages use the same registration as the floor mesh.
    Actual plaza leaves and the two lower LINK doors use their surveyed centres.
    """
    from survey_facade_doors import DOORS

    entries = []
    def add(key, owners, center, normal, width, depth, *, names=None, height=2.23):
        entries.append((key, owners.split(), center, normal, width, depth, names, height))

    # The actual outer leaf bank is rigidly located on the campus facade.
    for i, x in enumerate((52.174, 55.842, 59.954)):
        add(f"hq4-plaza-{i+1}", "HQ", (x, 27.24, 13.5151), (0, 1), 2.18,
            (-.45, .20), names=("현관 유리 너머 그늘",))
    for i, x in enumerate((16.624, 19.573)):
        add(f"lib4-plaza-{i+1}", "LIB", (x, 27.955, 13.03754), (0, 1), 2.18,
            (-.32, .12), names=("광장 면 | 문틀 뒤",))
    for entry in drawn_facade_apertures(manifest):
        add(*entry)

    for key, owner, floor, u, v, normal, width, depth in (
        ("h3-rear", "H3", "3h-1f", 34.8, 24, (0, 1), 2.17, (-.55, 1.05)),
        ("h3-west", "H3 H4", "3h-1f", 0, 12.5, (-1, 0), 1.84, (-.30, 1.10)),
    ):
        center = _frame(manifest, floor, u, v)
        if key in ("h3-rear", "h3-west"):
            x, low, south, _, span, *_ = DOORS[key]
            old = Vector((x, -south, low))
            rear = key == "h3-rear"
            tangent = Vector((1,0,0) if rear else (0,1,0))
            for obj in roots["H3"].children_recursive:
                if obj.type=="MESH" and obj.get("부위") in ("3호관 본체 · 외곽","북면 · 항공사진의 벽"):
                    _restore_relocated_skin(obj, old, tangent, span/2+.017, .001, 2.345 if rear else 2.295)
            if not rear:
                for obj in roots["H4"].children_recursive:
                    if obj.type=="MESH" and obj.get("부위","").endswith("연결통로 외장패널 줄눈 바탕"):
                        _restore_relocated_skin(obj, old, tangent, span/2+.017, .110, 2.295)
            _move_frame(roots["H3"], key, Vector(center) - old)
        add(key, owner, center, normal, width, depth)
    # The eastern low wing and the north glass tower have deep facade returns.
    # Their surveyed outer frames sit beyond the drawn inner wall; clear the
    # intervening double skin along the line between the actual two openings.
    for key, owner, floor, u, v in (
        ("h3-east", "H3", "3h-1f", 101.4, 12.5),
        ("h4-lift", "H4", "4h-1f", 10.8, 59.5),
    ):
        inner = Vector(_frame(manifest, floor, u, v))
        x, foot, south, _, width, *_ = DOORS[key]
        outer = Vector((x,-south,foot))
        direction = (outer-inner).xy.normalized()
        center = (outer+inner)*.5
        center.z = min(foot, inner.z)
        half = (outer-inner).xy.length/2
        add(key, owner, center, direction, width-.12, (-half-.14, half+.09))

    # Both libraries connect to the LINK/HQ skin, even where it is visually
    # one flat surface. Derive the exact doorway centre from the final drawing.
    for floor in ("lib-1f", "1h-1f", "lib-4f", "1h-4f"):
        for door in manifest[floor]["portals"]:
            boundary = 36.0 if floor.startswith("lib") else 0.0
            if door["orient"] != "V" or abs(door["x"] - boundary) > .005:
                continue
            add(floor+"-library-link", "HQ LINK LIB",
                _frame(manifest, floor, door["x"], door["y"]), (1, 0),
                door["w"]-.06, (-.34, .34))

    bpy.context.view_layer.update()
    changed = {}
    for key, owners, center, normal, width, depth, names, height in entries:
        forward = Vector((*normal, 0))
        across = Vector((forward.y, -forward.x, 0))
        low = Vector(center)
        spans = [(-width/2, width/2), depth, (.001, height)]
        for owner in owners:
            for obj in roots[owner].children_recursive:
                if not _exterior(obj) or (names and not any(n in obj.name for n in names)):
                    continue
                if cut_prism(obj, low, (across, forward, Vector((0, 0, 1))), spans):
                    changed.setdefault(key, []).append(obj.name)
    landings = [
        # The measured 1F floors are at +0.03. The original aerial DEM has
        # +0.84..0.90 beneath the glass/terrace and the former open LINK seam.
        (48.55, 6.94, 51.51, 7.55, 3.8, -.035),
        (7.33, -8.334, 37.33, -.55, 2.2, -.035),
        (35.45, 12.20, 38.20, 15.15, 1.20, -.035),
    ]
    for obj in roots["LAND"].children_recursive:
        label = obj.get("부위","")
        if obj.type!="MESH":
            continue
        if label == "도서관 측면과 유리 연결부 사이 · 정사영상 지면":
            # This old aerial infill spans the east library gate and the LINK
            # threshold. Grading only the doorway left the rest of the same
            # patch up to 0.91 m above the lobby. Cover its full survey polygon.
            if not obj.get("lib1_infill_graded"):
                _grade_low_paving(obj, [(34.49, 8.09, 37.06, 14.71, .10, -.035)])
                obj["lib1_infill_graded"]=True
            continue
        if obj.get("plan_landing_grade"):
            continue
        if label in ("지면 · 건물 사이 외부 마당과 보행 공간",
                     "지면 · 대학본부 경인로 면 · 식재 구역", "지면 · 도서관 남측 · 식재 구역"):
            _grade_low_paving(obj, landings)
            obj["plan_landing_grade"]=True
    return {key:len(objects) for key,objects in changed.items()}
