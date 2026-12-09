"""Photographed DMU tree surfaces on the model's already registered woody geometry."""
import hashlib
import json
from collections import defaultdict
from pathlib import Path

import bpy
import numpy as np

ASSETS = Path(__file__).resolve().with_name("v7_bark_assets")
SOURCE = "https://m.blog.naver.com/money1950/224062473501"
TITLES = {"broadleaf": "수피 · 광장 실사진", "pine": "수피 · 전정수 실사진", "field": "수피 · 관람석 실사진"}
OLD_PLAZA = "수목 · 광장의 얼룩 껍질"
OLD_FIELD = "수목 · 관람석의 세로 박피"
OLD_COURT = "수목 · 세로 결 껍질"


def material_for(family, scales):
    name = TITLES[family]
    old = bpy.data.materials.get(name)
    if old and old.get("수피 판본") == 7:
        return old
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    shader = nodes.get("Principled BSDF")
    shader.inputs["Metallic"].default_value = 0
    shader.inputs["Specular IOR Level"].default_value = .22
    links = mat.node_tree.links
    for prop, suffix, color, y in (
        ("Base Color", "color.jpg", "sRGB", 350),
        ("Roughness", "rough.jpg", "Non-Color", 50),
        ("Normal", "normal.png", "Non-Color", -220),
    ):
        filename = f"{family}-{suffix}"
        image = bpy.data.images.load(str(ASSETS / filename), check_existing=True)
        image.colorspace_settings.name = color
        if not image.packed_file:
            image.pack()
        tex = nodes.new("ShaderNodeTexImage")
        tex.image = image
        tex.location = (-600, y)
        tex.label = prop
        tex.interpolation = "Linear"
        tex.extension = "REPEAT"
        if prop == "Normal":
            normal = nodes.new("ShaderNodeNormalMap")
            normal.location = (-280, y)
            normal.inputs["Strength"].default_value = {"broadleaf": .80, "pine": .64, "field": .52}[family]
            links.new(tex.outputs["Color"], normal.inputs["Color"])
            links.new(normal.outputs["Normal"], shader.inputs["Normal"])
        else:
            links.new(tex.outputs["Color"], shader.inputs[prop])
    mat["수피 판본"] = 7
    mat["tree_bark_family"] = family
    mat["근거"] = SOURCE
    mat["표현"] = "동일 캠퍼스에서 촬영한 줄기 표본을 재사용. 명암에서 요철·거칠기를 추정함. 개별 수종·가지 무늬·실제 단차 미확인."
    mat["1회 반복 모형 길이 m"] = list(map(float, scales[family]))
    return mat


def choose_family(obj, mat):
    if not mat:
        return None
    if mat.get("tree_bark_family") in TITLES:
        return mat["tree_bark_family"]
    name = mat.name
    label = obj.get("부위", obj.name)
    if name == OLD_FIELD:
        return "field"
    if name == OLD_PLAZA:
        return "pine" if "3호관 화단" in label else "broadleaf"
    if name == OLD_COURT:
        return "broadleaf" if "넓은 수관" in label or "2호관" in label else "pine"
    return None


def get_array(collection, field, count, dtype):
    data = np.empty(count, dtype=dtype)
    collection.foreach_get(field, data)
    return data


def phase(center):
    # Stable through file reloads and repeated builds; adjacent trees sample other parts of the photo.
    data = np.rint(center * 1000).astype("<i8").tobytes()
    a, b = np.frombuffer(hashlib.blake2s(data, digest_size=8).digest(), dtype="<u4")
    return np.array((float(a), float(b))) / (2**32)


def ring_profile(mesh, face, face_count):
    """TreeMesh.stem has two caps and vertex rings, including on bent and horizontal branches."""
    start_cap = list(mesh.polygons[face].vertices)
    n = len(start_cap)
    first = start_cap[-1]
    if n < 3 or start_cap != list(range(first + n - 1, first - 1, -1)):
        return None
    probe = face + 1
    ring = first
    while probe < face_count:
        polygon = mesh.polygons[probe]
        values = list(polygon.vertices)
        if values == list(range(ring, ring + n)):
            return (first, n, (ring - first) // n + 1, probe) if ring > first else None
        if values != [ring, ring + 1, ring + n + 1, ring + n]:
            return None
        # Each strip is emitted as one quad per side, in ring order.
        probe += n
        ring += n
    return None


def unwrap_rings(xyz, uv, starts, counts, face, profile, scale):
    first, n, nrings, end = profile
    rings = xyz[first:first + nrings*n].reshape(nrings, n, 3)
    centers = rings.mean(axis=1)
    edges = np.linalg.norm(np.roll(rings, -1, axis=1) - rings, axis=2)
    arcs = np.column_stack((np.zeros(nrings), np.cumsum(edges, axis=1)))
    # Each half of a cylinder samples the same photo strip in reverse. This joins both ends
    # without a seam or enforcing one complete photo repeat on a pencil-thin twig.
    opposite = n // 2
    extent = arcs[:, -1] * .5
    fraction = np.empty_like(arcs)
    fraction[:, :opposite+1] = arcs[:, :opposite+1] / np.maximum(arcs[:, opposite:opposite+1], .000001)
    fraction[:, opposite+1:] = ((arcs[:, -1:] - arcs[:, opposite+1:]) /
                                np.maximum(arcs[:, -1:] - arcs[:, opposite:opposite+1], .000001))
    offset = phase(centers[0])
    u = (fraction - .5) * extent[:, None] / scale[0] + offset[0]
    v = np.r_[0., np.cumsum(np.linalg.norm(np.diff(centers, axis=0), axis=1))] / scale[1] + offset[1]
    params = np.stack((u, np.broadcast_to(v[:, None], u.shape)), axis=-1)
    corners = np.stack((params[:-1, :-1], params[:-1, 1:], params[1:, 1:], params[1:, :-1]), axis=2)
    uv[starts[face+1]:starts[end]] = corners.reshape(-1, 2)
    # Exposed ends need valid derivative directions too, including taper tips.
    for cap, ring_idx in ((face, 0), (end, -1)):
        cap_points = rings[ring_idx] - centers[ring_idx]
        x = cap_points[0] / max(np.linalg.norm(cap_points[0]), 1.e-9)
        normal = np.cross(cap_points[0], cap_points[1])
        normal /= max(np.linalg.norm(normal), 1.e-9)
        y = np.cross(normal, x)
        cap_uv = np.column_stack((cap_points @ x / scale[0], cap_points @ y / scale[1])) + offset
        uv[starts[cap]:starts[cap]+counts[cap]] = cap_uv[::-1] if cap == face else cap_uv


def unwrap_other(mesh, xyz, uv, starts, faces, scale):
    """General cylinder mapping for additional, tagged branch meshes with arbitrary topology."""
    parents = {}
    def find(x):
        while parents[x] != x:
            parents[x] = parents[parents[x]]
            x = parents[x]
        return x
    face_verts = {}
    for i in faces:
        verts = list(mesh.polygons[i].vertices)
        face_verts[i] = verts
        for vertex in verts:
            parents.setdefault(vertex, vertex)
        for vertex in verts[1:]:
            parents[find(vertex)] = find(verts[0])
    groups = defaultdict(list)
    for i, verts in face_verts.items():
        groups[find(verts[0])].append(i)
    for islands in groups.values():
        vertices = sorted({v for i in islands for v in face_verts[i]})
        points = xyz[vertices]
        center = points.mean(axis=0)
        p = points - center
        _, axes = np.linalg.eigh(p.T @ p)
        axis = axes[:, -1]
        # Orient along the branch, independent of mesh/world axes and unapplied scale.
        if axis[np.argmax(np.abs(axis))] < 0:
            axis = -axis
        x = axes[:, 0]
        y = np.cross(axis, x)
        depth = p @ axis
        radius = np.median(np.hypot(p @ x, p @ y))
        theta = np.arctan2(p @ y, p @ x)
        tex = np.column_stack((np.abs(theta) * radius / scale[0], depth / scale[1])) + phase(center)
        point_uv = dict(zip(vertices, tex))
        for i in islands:
            verts = face_verts[i]
            projected = np.array([point_uv[v] for v in verts])
            if np.ptp(projected[:, 1]) < 1.e-5:  # planar end cap
                cap = xyz[verts] - center
                projected = np.column_stack((cap @ x / scale[0], cap @ y / scale[1])) + phase(center)
            uv[starts[i]:starts[i]+len(verts)] = projected
    return len(groups)


def attach_lateral(xyz, first, n, leader):
    """Close the air gap between a pine_pads lateral's existing basal ring and its own leader."""
    ring = xyz[first:first+n]
    start = ring.mean(axis=0)
    axis, radii = leader
    directions = np.diff(axis, axis=0)
    t = np.clip(np.sum((start - axis[:-1]) * directions, axis=1) /
                np.maximum(np.sum(directions * directions, axis=1), 1.e-9), 0., 1.)
    points = axis[:-1] + t[:, None] * directions
    distance = np.linalg.norm(points - start, axis=1)
    index = int(np.argmin(distance))
    radius = radii[index] * (1-t[index]) + radii[index+1] * t[index]
    if distance[index] < radius * .78:
        return False
    # Preserve the branch tip, elbow, height and existing tree registration.
    # Only the first ring moves inside the parent so its flat end is hidden.
    xyz[first:first+n] += points[index] - start
    return True


def surface_object(obj, targets, scales):
    if obj.data.users > 1:
        obj.data = obj.data.copy()
    mesh = obj.data
    total = len(mesh.polygons)
    indices = get_array(mesh.polygons, "material_index", total, np.int32)
    starts = get_array(mesh.polygons, "loop_start", total, np.int32)
    counts = get_array(mesh.polygons, "loop_total", total, np.int32)
    xyz = get_array(mesh.vertices, "co", len(mesh.vertices)*3, np.float32).reshape(-1,3)
    matrix = np.asarray(obj.matrix_world)
    xyz = xyz @ matrix[:3, :3].T + matrix[:3, 3]
    layer = mesh.uv_layers.active or mesh.uv_layers.new(name="UVMap")
    uv = get_array(layer.uv, "vector", len(mesh.loops)*2, np.float32).reshape(-1,2)
    counts_out = {"faces": 0, "tube_islands": 0, "other_islands": 0, "branch_joins": 0}
    for slot, family in targets.items():
        faces = np.flatnonzero(indices == slot)
        if not len(faces):
            # Some crown-only meshes intentionally have an unused bark slot.
            continue
        counts_out["faces"] += len(faces)
        fallback = []
        cursor = 0
        # Only this legacy generator emits seven-sided leaders paired with five-sided
        # primary laterals in these precise dimensions. New trees may use any topology.
        source_name = obj.material_slots[slot].material.name
        label = obj.get("부위", obj.name)
        pine_pads = (source_name == OLD_COURT and
                     ("시계 화단 ·" in label or "항공사진 수관" in label or "식재 띠의 수관" in label))
        leader = None
        while cursor < len(faces):
            face = int(faces[cursor])
            profile = ring_profile(mesh, face, total)
            if profile and np.all(indices[face:profile[-1]+1] == slot):
                first, n, nrings, _ = profile
                if pine_pads and n == 7 and nrings in (4, 5):
                    rings = xyz[first:first+n*nrings].reshape(nrings,n,3)
                    axis = rings.mean(axis=1)
                    leader = (axis, np.linalg.norm(rings-axis[:,None,:], axis=2).mean(axis=1))
                elif leader is not None and n == 5 and nrings == 3:
                    counts_out["branch_joins"] += int(attach_lateral(xyz, first, n, leader))
                unwrap_rings(xyz, uv, starts, counts, face, profile, scales[family])
                cursor += profile[-1] + 1 - face
                counts_out["tube_islands"] += 1
            else:
                fallback.append(face)
                cursor += 1
        if fallback:
            counts_out["other_islands"] += unwrap_other(mesh, xyz, uv, starts, fallback, scales[family])
        obj.material_slots[slot].material = material_for(family, scales)
    if counts_out["faces"]:
        if counts_out["branch_joins"]:
            local = (xyz - matrix[:3, 3]) @ np.linalg.inv(matrix[:3, :3]).T
            mesh.vertices.foreach_set("co", np.ascontiguousarray(local, dtype=np.float32).ravel())
        layer.uv.foreach_set("vector", uv.ravel())
        mesh.update()
        obj["수피 표면 판본"] = 7
    return counts_out


def apply_materials(roots):
    scales = json.loads((ASSETS / "scale.json").read_text(encoding="utf-8-sig"))
    objects = {child for root in roots.values() for child in (root, *root.children_recursive)}
    records = {}
    for obj in sorted(objects, key=lambda ob: ob.name):
        if obj.type != "MESH" or obj.get("수피 표면 판본") == 7:
            continue
        targets = {i: family for i, slot in enumerate(obj.material_slots)
                   if (family := choose_family(obj, slot.material))}
        if not targets:
            continue
        counts = surface_object(obj, targets, scales)
        if counts["faces"]:
            records[obj.name] = counts
    return records


def apply(roots):
    import tree_contacts
    contacts = tree_contacts.apply(roots)
    bpy.context.view_layer.update()
    return {"contacts": contacts, "bark": apply_materials(roots)}
