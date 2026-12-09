"""Register only the portions of Hall 7's forecourt seen in the two exterior views."""
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

from facade_7 import FRONT_PHOTO, Front


VIDEO = 'https://www.youtube.com/watch?v=ZsyazdveeJI&t=2s'
ASSETS = Path(__file__).with_name('v7_h7_assets')
MARKER = '7호관 중정 사진 포장 v7'

# Coordinates relative to the registered entrance jambs and the existing
# right planter lip. Both photographs end within the courtyard. These limits
# clip our observation; they are not extra kerbs or a new surveyed footpath.
# All rings are convex. No pavement is inferred beneath the planted beds.
PAVING = (
    ((-2.85,.40),(-2.10,.40),(-2.10,2.08),(-2.85,2.08)),
    ((-2.10,.27),(2.10,.27),(2.10,4.10),(-2.10,4.10)),
    ((2.10,.47),(2.53,.47),(2.53,1.91),(2.10,1.91)),
    ((-2.96,1.91),(7.40,1.91),(7.40,3.44),(-2.96,3.44)),
    ((-2.96,3.44),(2.90,3.44),(3.52,6.05),(-2.58,6.05)),
    # In the architecture department footage the paving continues on the
    # left of the lip between the *two* visibly planted areas. Restrict this
    # additional footprint to the visible open middle, away from their bases.
    ((-5.55,3.12),(-2.72,2.63),(-2.55,5.63),(-5.36,5.31)),
)
# The pale strips on the far and near-left sides of the sandy court meet
# at the corner visible at (566,847) in the 1040 x 960 university photograph.
EDGE = (
    ((2.90,3.44),(7.40,3.44),(7.40,3.57),(2.93,3.57)),
    ((2.90,3.44),(3.04,3.56),(3.66,6.05),(3.52,6.05)),
)


def _appearance():
    mat = bpy.data.materials.get('7호관 중정 · 영상에서 본 맞물림 보도블록')
    if mat:
        return mat
    mat = bpy.data.materials.new('7호관 중정 · 영상에서 본 맞물림 보도블록')
    mat.use_nodes = True
    mat.diffuse_color = (.19,.20,.17,1)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .91
    for name, is_normal in (('path-h7-blocks.jpg',False),('path-h7-blocks-normal.png',True)):
        image = bpy.data.images.load(str(ASSETS / name), check_existing=True)
        if is_normal:
            image.colorspace_settings.name = 'Non-Color'
        image.pack()
        image.filepath = '//v7_h7_assets/' + name
        texture = nodes.new('ShaderNodeTexImage')
        texture.image = image
        if is_normal:
            normal = nodes.new('ShaderNodeNormalMap')
            normal.inputs['Strength'].default_value = .72
            links.new(texture.outputs['Color'], normal.inputs['Color'])
            links.new(normal.outputs['Normal'], shader.inputs['Normal'])
        else:
            links.new(texture.outputs['Color'], shader.inputs['Base Color'])
    mat['영상'] = VIDEO
    mat['색 기준'] = FRONT_PHOTO
    return mat


def _clip_patches(obj, front, pavers, stone):
    mesh = bmesh.new()
    try:
        mesh.from_mesh(obj.data)
        uv = mesh.loops.layers.uv.verify()
        world = obj.matrix_world
        inv = world.inverted()
        origin = Vector((*front.origin,0))
        axis, normal = Vector((*front.axis,0)), Vector((*front.normal,0))

        def coord(point):
            relative = world @ point - origin
            return Vector((relative.dot(axis),relative.dot(normal)))

        painted = 0
        for polygons, material in ((PAVING,pavers),(EDGE,stone)):
            for ring in polygons:
                ring = [Vector(p) for p in ring]
                edges = list(zip(ring,ring[1:]+ring[:1]))
                inward = [Vector((a.y-b.y,b.x-a.x)).normalized() for a,b in edges]
                lo = [min(p[i] for p in ring) for i in (0,1)]
                hi = [max(p[i] for p in ring) for i in (0,1)]
                def nearby(face):
                    points = [coord(v.co) for v in face.verts]
                    return all(max(p[i] for p in points)>lo[i]-1e-4 and
                               min(p[i] for p in points)<hi[i]+1e-4 for i in (0,1))
                for (a,b),direction in zip(edges,inward):
                    crossed = []
                    for face in mesh.faces:
                        if nearby(face):
                            distances = [(coord(v.co)-a).dot(direction) for v in face.verts]
                            if min(distances)<-1e-5 and max(distances)>1e-5:
                                crossed.append(face)
                    if crossed:
                        parts = set(crossed)
                        for face in crossed:
                            parts.update(face.verts)
                            parts.update(face.edges)
                        bmesh.ops.bisect_plane(mesh,geom=list(parts),dist=1e-6,
                            plane_co=inv @ (origin+axis*a.x+normal*a.y),
                            plane_no=world.to_3x3().transposed() @ (axis*direction.x+normal*direction.y))
                assigned = [f for f in mesh.faces if nearby(f) and
                            all((coord(f.calc_center_median())-a).dot(n)>-1e-6
                                for (a,b),n in zip(edges,inward))]
                if not assigned:
                    continue
                slot = obj.data.materials.find(material.name)
                if slot<0:
                    slot = len(obj.data.materials)
                    obj.data.materials.append(material)
                for face in assigned:
                    face.material_index = slot
                    for loop in face.loops:
                        u, d = coord(loop.vert.co)
                        loop[uv].uv = (u/1.48,d/1.68) if material==pavers else (u*2,d*2)
                painted += len(assigned)
        if painted:
            mesh.to_mesh(obj.data)
            obj.data.update()
            obj[MARKER] = '현관과 화단 앞 블록, 흙마당의 밝은 돌 테두리가 사진에 보이는 부분. 토지 높이는 기존 항공 지형을 따름.'
        return painted
    finally:
        mesh.free()


def apply(roots):
    root = roots['H7']
    if root.get(MARKER):
        return
    front = Front(None)
    pavers = _appearance()
    stone = next(mat for mat in bpy.data.materials if mat.name.startswith('7호관 현관 바닥 · 회녹색 석재'))
    labels = ('7호관 동쪽','건물 사이 외부 마당')
    count = sum(_clip_patches(obj,front,pavers,stone) for obj in bpy.context.scene.objects
                if obj.type=='MESH' and any(s in obj.get('부위','') for s in labels))
    if not count:
        raise RuntimeError('Missing exterior terrain at the Hall 7 courtyard.')
    root[MARKER] = count
    root['현관 포장 사진 대조'] = '공식 사진과 건축과 영상 00:00~00:04. 회갈색 맞물림 블록과 흙마당 가장자리의 회색 돌띠. 사진 밖 포장 범위, 수관 아래와 실제 줄눈 치수는 미확인.'
