"""Photo-registered relief on the central monument and details on the plaza clock."""
import math
from pathlib import Path

import bpy
import bmesh

import plaza_clock


SOURCE = 'https://www.dongyang.ac.kr/bbs/dmu/758/60144/download.do#page=15'
IMAGE = Path(__file__).with_name('fixture_assets') / 'statue-front.png'


def finish_monument(figure, pedestal):
    mesh = figure.data
    # The supplied four-view reconstruction has a separate vertex per polygon
    # corner. Weld equal positions so adjacent faces share the same lighting.
    stitched = bmesh.new()
    try:
        stitched.from_mesh(mesh)
        bmesh.ops.remove_doubles(stitched, verts=list(stitched.verts), dist=.00001)
        stitched.to_mesh(mesh)
    finally:
        stitched.free()
    mesh.update()
    existing = mesh.materials[0]
    surface = existing.copy()
    surface.name = '만우 동상 · 학교 사진에서 읽은 정면 음영'
    mesh.materials.append(surface)
    shader = surface.node_tree.nodes.get('Principled BSDF')
    picture = surface.node_tree.nodes.new('ShaderNodeTexImage')
    picture.image = bpy.data.images.load(str(IMAGE),check_existing=True)
    if not picture.image.packed_file:
        picture.image.pack()
    picture.extension = 'EXTEND'
    surface.node_tree.links.new(picture.outputs['Color'],shader.inputs['Base Color'])
    uv = mesh.uv_layers.new(name='학교 사진 · 정면 24도')
    # The pedestal's X edges are asymmetric around the source's shape origin.
    # Subtracting their known offset restores exactly the common trace origin.
    origin_x = pedestal.location.x - .035
    origin_y = pedestal.location.y
    zmin = min(v.co.z for v in mesh.vertices) + figure.location.z
    yaw = math.radians(24)
    c, s = math.cos(yaw), math.sin(yaw)
    for face in mesh.polygons:
        if abs(face.normal.z) < .7:
            face.use_smooth = True
        incidence = -c*face.normal.x - s*face.normal.y
        if incidence < .18:
            continue
        variant = min(3, int((incidence-.18)*5.3))
        face.material_index = 1
        for loop_id in face.loop_indices:
            vertex = mesh.vertices[mesh.loops[loop_id].vertex_index].co
            dx = vertex.x + figure.location.x - origin_x
            dy = vertex.y + figure.location.y - origin_y
            # Original school photo trace, front published in college periodical.
            h = (vertex.z+figure.location.z-zmin)/2.95
            photo_x = 515 + (501-515)*h + (-dy*c + dx*s)*359/(1.023*2.95)
            photo_y = 375 - 359*h
            u = max(.01, min(.99, (photo_x-435)/135))
            uv.data[loop_id].uv = ((variant+u)/4, 1-(photo_y-10)/370)
    figure['정면 근거'] = SOURCE
    figure['정면 표현'] = '공식 사진에서 보이는 안경·재킷·넥타이·신발의 명암. 측후면은 기존 네 방향 사진 윤곽. 얼굴의 실제 굴곡과 정밀 치수는 모름.'
    mesh.update()


def apply(scene, roots):
    plaza_clock.apply(scene, roots)
    figure = scene.objects.get('인물상 · 사진 네 방향 외곽')
    pedestal = scene.objects.get('동상 · 각석 받침')
    if figure is None or pedestal is None:
        raise ValueError('광장 원본에 동상이나 받침이 없습니다.')
    if not figure.get('정면 근거'):
        finish_monument(figure, pedestal)
