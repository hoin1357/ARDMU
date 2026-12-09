"""Observed roof appearance at the library and its glazed link, Seoul S-Map."""
from pathlib import Path

import bpy


def material(name, rgb):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    color = tuple(((c / 255 + 0.055) / 1.055) ** 2.4 for c in rgb) + (1.0,)
    mat.diffuse_color = color
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = color
    mat['근거'] = '서울시 S-Map 2022·2024·2025 정사영상. 지붕의 색 및 무늬만 확인.'
    return mat


def slot(mesh, mat):
    index = mesh.materials.find(mat.name)
    if index < 0:
        index = len(mesh.materials)
        mesh.materials.append(mat)
    return index


def apply(roots):
    link = next(ob for ob in roots['LINK'].children_recursive
                if ob.type == 'MESH' and ob.name.startswith('연결부 외피'))
    if link.data.users > 1:
        link.data = link.data.copy()
    tops = [p for p in link.data.polygons if p.normal.z > 0.99]
    assert len(tops) == 1, '연결 건물 외피의 지붕 면을 찾을 수 없음'
    roof_mat = material('연결부 윗면 · 항공사진 밝은 회색', (173, 175, 170))
    tops[0].material_index = slot(link.data, roof_mat)

    panel = next(ob for ob in roots['LIB'].children_recursive if ob.type == 'MESH'
                 and ob.name.startswith('도로 쪽 청회색') and '반사' in ob.name)
    if panel.data.users > 1:
        panel.data = panel.data.copy()
    mesh = panel.data
    rows = sorted((p for p in mesh.polygons if p.normal.z > 0.9), key=lambda p: p.center.y)
    assert len(rows) == 3, '도로 쪽 옥상 판의 기존 윗면 3개를 찾을 수 없음'
    panel_mat = material('도서관 도로 쪽 옥상 판 · 정사영상 격자', (75, 83, 95))
    panel_slot = slot(mesh, panel_mat)
    nodes = panel_mat.node_tree.nodes
    tex = nodes.get('관찰된 옥상 판 무늬')
    if tex is None:
        tex = nodes.new('ShaderNodeTexImage')
        tex.name = '관찰된 옥상 판 무늬'
    if tex.image is None:
        photo = bpy.data.images.load(str(Path(__file__).with_name('library-panel-2025.png')), check_existing=True)
        if not photo.packed_file:
            photo.pack()
        tex.image = photo
    tex.extension = 'EXTEND'
    shader = nodes.get('Principled BSDF')
    if not shader.inputs['Base Color'].is_linked:
        panel_mat.node_tree.links.new(tex.outputs['Color'], shader.inputs['Base Color'])
    uv = mesh.uv_layers.active or mesh.uv_layers.new(name='항공사진')
    for index, poly in enumerate(rows):
        poly.material_index = panel_slot
        corners = [mesh.vertices[mesh.loops[i].vertex_index].co for i in poly.loop_indices]
        x0, x1 = min(v.x for v in corners), max(v.x for v in corners)
        y0, y1 = min(v.y for v in corners), max(v.y for v in corners)
        for i, co in zip(poly.loop_indices, corners):
            uv.data[i].uv = ((co.x - x0) / (x1 - x0), (index + (co.y - y0) / (y1 - y0)) / len(rows))
    panel['판독 범위'] = '사진상 가로 16칸·세로 3줄. 쓰임새와 지붕에서의 높이는 미확인.'
    return {'link_top_faces': len(tops), 'library_panel_rows': len(rows)}
