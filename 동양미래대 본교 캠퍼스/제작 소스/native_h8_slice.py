"""Move the photographed rear portion of an H8 floor without stretching its surfaces."""

import bmesh
from mathutils import Matrix, Vector


_EPS = 1e-5


def _cut(bm, normal, offset, limit, other_normal, other_offset, other_limit):
    crossing = []
    for face in bm.faces:
        if all(other_normal.dot(v.co) + other_offset >= other_limit - _EPS for v in face.verts):
            continue
        distances = [normal.dot(v.co) + offset - limit for v in face.verts]
        if min(distances) < -_EPS and max(distances) > _EPS:
            crossing.append(face)
    if crossing:
        verts = {v for face in crossing for v in face.verts}
        edges = {e for face in crossing for e in face.edges}
        bmesh.ops.bisect_plane(
            bm, geom=[*verts, *edges, *crossing],
            plane_co=normal * ((limit - offset) / normal.length_squared),
            plane_no=normal.normalized(), dist=_EPS / normal.length,
        )


def shift_rear_mesh(obj, s, du, dv, split=-4.45, cap=8.70):
    """Translate only surfaces inside u < cap, v < split in the survey Space."""
    if obj.type != "MESH" or not obj.data.polygons or (du == 0 and dv == 0):
        return False
    mesh = obj.data
    world = obj.matrix_world
    basis = world.to_3x3()
    u, v = Vector((s.cs, s.sn, 0)), Vector((-s.sn, s.cs, 0))
    origin = world.translation - Vector(s.origin)
    un, vn = basis.transposed() @ u, basis.transposed() @ v
    u0, v0 = u.dot(origin), v.dot(origin)
    us = [un.dot(p.co) + u0 for p in mesh.vertices]
    vs = [vn.dot(p.co) + v0 for p in mesh.vertices]
    if min(us) >= cap - _EPS or min(vs) >= split - _EPS:
        return False
    delta = basis.inverted() @ (du * u + dv * v)
    if max(us) <= cap + _EPS and max(vs) <= split + _EPS:
        if mesh.users > 1:
            obj.data = mesh.copy()
        obj.data.transform(Matrix.Translation(delta), shape_keys=True)
        obj.data.update()
        return True

    bm = bmesh.new()
    try:
        bm.from_mesh(mesh)
        # Encoded custom normals depend on the adjacency of the original corner.
        # Carry their vectors through interpolation before rebuilding that adjacency.
        normal_name = None
        if mesh.has_custom_normals:
            normals = bm.loops.layers.float_vector.new("h8_slice_corner_normal")
            normal_name = normals.name
            for face in bm.faces:
                for loop, index in zip(face.loops, mesh.polygons[face.index].loop_indices):
                    loop[normals] = mesh.corner_normals[index].vector
        _cut(bm, vn, v0, split, un, u0, cap)
        _cut(bm, un, u0, cap, vn, v0, split)
        moving = []
        for face in bm.faces:
            middle = face.calc_center_median()
            if un.dot(middle) + u0 < cap - _EPS and vn.dot(middle) + v0 < split - _EPS:
                moving.append(face)
        if not moving:
            return False
        # Duplicate the moved region with its own boundary vertices. The stationary
        # surfaces retain their original cut edges, even where two faces share a point.
        verts = {vert for face in moving for vert in face.verts}
        edges = {edge for face in moving for edge in face.edges}
        copied = bmesh.ops.duplicate(bm, geom=[*verts, *edges, *moving])
        for item in copied["geom"]:
            if isinstance(item, bmesh.types.BMVert):
                item.co += delta
        bmesh.ops.delete(bm, geom=moving, context="FACES")
        if mesh.users > 1:
            obj.data = mesh.copy()
            mesh = obj.data
        bm.to_mesh(mesh)
        if normal_name is not None:
            attr = mesh.attributes[normal_name]
            preserved = [tuple(item.vector.normalized()) for item in attr.data]
            mesh.attributes.remove(attr)
            mesh.normals_split_custom_set(preserved)
        mesh.update()
        return True
    finally:
        bm.free()
