"""Extend the Hall 7 court's photographed pavers only beside the entrance stone."""
import bmesh
import bpy
from mathutils import Vector

from facade_7 import Front


def apply(roots):
    root = roots['H7']
    if root.get('건축과 현관 영상 포장 반영'):
        return
    front = Front(None)
    origin = Vector((*front.origin, 0))
    axes = (Vector((*front.axis, 0)), Vector((*front.normal, 0)))
    # The front photo shows about 0.9 m left of the stone lip. Stay inside
    # its image edge. Coordinates use the existing Hall 7 landing registration.
    bounds = ((-2.85, -2.10), (.40, 2.08))
    pavers = next((mat for mat in bpy.data.materials if mat.name.startswith('7호관 현관 바닥 · 정면 사진에서 채취한')), None)
    if pavers is None:
        raise RuntimeError('Load the Hall 7 courtyard surface before its photo correction')

    painted = 0
    for obj in bpy.context.scene.objects:
        label = obj.get('부위', '')
        if obj.type != 'MESH' or not any(t in label for t in ('7호관 동쪽', '건물 사이 외부 마당')):
            continue
        matrix = obj.matrix_world
        inverse = matrix.inverted()
        mesh = bmesh.new()
        try:
            mesh.from_mesh(obj.data)

            def uv_at(pos):
                vector = (matrix @ pos) - origin
                return tuple(vector.dot(axis) for axis in axes)

            def overlaps(face):
                points = [uv_at(v.co) for v in face.verts]
                return all(max(p[i] for p in points) > low - 1e-6 and
                           min(p[i] for p in points) < high + 1e-6
                           for i, (low, high) in enumerate(bounds))

            for i, axis in enumerate(axes):
                for distance in bounds[i]:
                    crossing = []
                    for face in mesh.faces:
                        if overlaps(face):
                            coords = [uv_at(v.co)[i] for v in face.verts]
                            if min(coords) < distance - 1e-5 and max(coords) > distance + 1e-5:
                                crossing.append(face)
                    if crossing:
                        region = set(crossing)
                        for face in crossing:
                            region.update(face.edges)
                            region.update(face.verts)
                        bmesh.ops.bisect_plane(mesh, geom=list(region), dist=1e-6,
                            plane_co=inverse @ (origin + axis * distance),
                            plane_no=matrix.to_3x3().transposed() @ axis)
            inside = [f for f in mesh.faces if all(low < n < high for n, (low, high)
                      in zip(uv_at(f.calc_center_median()), bounds))]
            if not inside:
                continue
            slot = obj.data.materials.find(pavers.name)
            if slot < 0:
                slot = len(obj.data.materials)
                obj.data.materials.append(pavers)
            texture_coords = mesh.loops.layers.uv.verify()
            for face in inside:
                face.material_index = slot
                for loop in face.loops:
                    u, d = uv_at(loop.vert.co)
                    loop[texture_coords].uv = (u / 5.9, d / 6.4)
            mesh.to_mesh(obj.data)
            obj.data.update()
            obj['7호관 현관 앞 포장 판독'] = '학교 정면사진과 건축과 2020년 영상 00:00~00:04에서 돌참 왼쪽 보도블록을 대조. 화단·수목 아래와 사진 밖 경계는 미확인.'
            painted += len(inside)
        finally:
            mesh.free()
    if not painted:
        raise RuntimeError('No Hall 7 landing surface matched the registered photo patch')
    root['건축과 현관 영상 포장 반영'] = painted
    root['현관 왼쪽 바닥 추가 근거'] = 'https://www.youtube.com/watch?v=ZsyazdveeJI&t=2s'

