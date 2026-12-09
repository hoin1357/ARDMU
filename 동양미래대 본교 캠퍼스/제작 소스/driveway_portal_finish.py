"""Exterior finishes from the August 2026 panorama at the main driveway fork."""

from pathlib import Path

import bpy


PANORAMA = 'https://map.kakao.com/?panoid=1213084044&pan=301.5&tilt=2&zoom=5'
ASSETS = Path(__file__).resolve().parent / 'driveway_portal_assets'


def photo_material(filename, label, roughness, repeat=False):
    material = bpy.data.materials.get(label) or bpy.data.materials.new(label)
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    image = bpy.data.images.load(str(ASSETS / filename), check_existing=True)
    if not image.packed_file:
        image.pack()
    nodes = material.node_tree.nodes
    texture = nodes.get('거리뷰 사진') or nodes.new('ShaderNodeTexImage')
    texture.name = '거리뷰 사진'
    texture.image = image
    texture.extension = 'REPEAT' if repeat else 'EXTEND'
    shader.inputs['Roughness'].default_value = roughness
    material.node_tree.links.new(texture.outputs['Color'], shader.inputs['Base Color'])
    material['현장 사진'] = PANORAMA
    return material


def apply(roots):
    land = roots['LAND']
    if land.get('주차장 입구 거리뷰 표면'):
        return

    from campus_driveway import garage_edge

    sign = photo_material('public-sign.jpg', '차량 정문 · 남색 출구·주차 안내판', .56)
    head = photo_material('headwall.jpg', '차량 정문 · 입구 위 돌판 줄눈', .84)
    stone = photo_material('stone-courses.jpg', '차량 정문 · 옹벽 분홍 돌판 줄눈', .86, True)
    labels = {ob.get('부위'): ob for ob in land.children_recursive if ob.type == 'MESH'}
    portal = '정문 주차장 입구 · '
    wall = '정문 주차장 진입부 · '
    targets = [(labels[portal+'짙은 안내 띠'], sign, None),
               (labels[portal+'위쪽 돌판'], head, None),
               (labels[wall+'남측 돌판 옹벽'], stone, 0),
               (labels[wall+'북측 돌판 옹벽'], stone, 1)]
    bpy.context.view_layer.update()
    for obj, material, side in targets:
        mesh = obj.data
        uv = mesh.uv_layers.active or mesh.uv_layers.new(name='거리뷰 표면')
        mesh.materials.append(material)
        slot = len(mesh.materials) - 1
        points = [obj.matrix_world @ vert.co for vert in mesh.vertices]
        y0, y1 = min(p.y for p in points), max(p.y for p in points)
        z0, z1 = min(p.z for p in points), max(p.z for p in points)
        for polygon in mesh.polygons:
            # The top coping and buried faces keep their own plain stone.
            if side is not None and any(abs(points[i].y - garage_edge(points[i].x, side)) > .025
                                        for i in polygon.vertices):
                continue
            polygon.material_index = slot
            for i in polygon.loop_indices:
                p = points[mesh.loops[i].vertex_index]
                if side is None:
                    uv.data[i].uv = ((p.y-y0)/(y1-y0), (p.z-z0)/(z1-z0))
                else:
                    # Both walls have the same stone bond. Mirror the lateral
                    # direction so adjacent courses align along each approach.
                    u = (p.x-67.70) / 1.75
                    uv.data[i].uv = (u if side else -u, (p.z-z0) / .68)
        obj['현장 사진'] = PANORAMA
    land['주차장 입구 거리뷰 표면'] = PANORAMA
