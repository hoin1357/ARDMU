"""Facilities visible on the north end of the plaza's central crosswalk."""
from math import cos, sin, tau
from pathlib import Path

import bpy
from campus_mesh import rgb_material
from fixture_surfaces import material
from plaza_lighting_detail import lamp_mesh, simple_mat
from site_frame import METRES_PER_PIXEL, xy


SCHOOL = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus4-1.jpg'
VISIT = 'https://m.blog.naver.com/money1950/224062473501'
GRADE = 12.92
TEXTURE = Path(__file__).with_name('patrol_grounds_assets') / 'plaza' / 'h3-direction-plates.png'
POLES = ((.09, 64.64), (17.61, 64.64))


def apply(roots):
    root = roots['SITE']
    if root.get('3호관 중앙 횡단로 시설 사진'):
        return
    collection = root.users_collection[0]
    steel = material('steel')
    lamp_materials = (steel, material('dark_steel'), steel,
        simple_mat('광장 가로등 · 투명한 원통 덮개', (.67,.71,.69), .19, .27),
        simple_mat('광장 가로등 · 주간 확산관', (.73,.72,.64), .52))
    for label, centre in zip(('서측','동측'), POLES):
        pole = lamp_mesh(root, collection, '3호관 중앙 횡단로 · '+label+' 화단 가로등', centre, GRADE, lamp_materials)
        pole['부위'] = '3호관 현관 앞 화단 · 가로등'
        pole['자료'] = SCHOOL+' · '+VISIT+' (2025.10.31 사진 07)'
        pole['미확인'] = '기초 중심과 등 높이는 학교 정면사진의 화단·기둥 기준 비례. 땅속 기초와 수관에 가린 등 상부는 미실측.'
        pole['component_role'] = 'plaza_fixture'

    atlas = bpy.data.materials.new('3호관 방향 안내판 · 학교 정면사진')
    atlas.use_nodes = True
    shader = atlas.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .7
    tex = atlas.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(str(TEXTURE), check_existing=True)
    if not tex.image.packed_file:
        tex.image.pack()
    tex.extension = 'EXTEND'
    atlas.node_tree.links.new(tex.outputs['Color'], shader.inputs['Base Color'])
    vertices, faces, slots, uv_faces = [], [], [], []

    def face(coords, slot, uv=None):
        i = len(vertices)
        vertices.extend(coords)
        faces.append(tuple(range(i, i+len(coords))))
        slots.append(slot)
        uv_faces.append(uv)

    x, y = POLES[1]
    # Image crop on the official 1040 × 681 photograph. West/east and
    # width/height come from the photographed face, at ~35 px per metre.
    for i, (lo, hi, top) in enumerate(((.045,.74,2.705),(-.83,-.005,2.54),
                                        (-.83,-.005,2.374),(-.83,-.005,2.209))):
        z = top + GRADE
        bottom = z - .158
        f, b = y-.075, y-.029
        v0, v1 = 1-(i+.97)/4, 1-(i+.03)/4
        a, c = x+lo, x+hi
        face(((a,f,bottom),(c,f,bottom),(c,f,z),(a,f,z)), 1,
             ((.006,v0),(.994,v0),(.994,v1),(.006,v1)))
        face(((c,b,bottom),(a,b,bottom),(a,b,z),(c,b,z)),0)
        face(((a,b,bottom),(a,f,bottom),(a,f,z),(a,b,z)),0)
        face(((c,f,bottom),(c,b,bottom),(c,b,z),(c,f,z)),0)
        face(((a,f,z),(c,f,z),(c,b,z),(a,b,z)),0)
        face(((a,b,bottom),(c,b,bottom),(c,f,bottom),(a,f,bottom)),0)

    # In the frontal shot, only the south-facing disk on the two planters
    # at the crossing can be resolved. The face lies behind the projecting rim.
    for u, v in ((370.5,148),(435.5,148.5)):
        px, py = xy(u,v)
        py -= 3.72*METRES_PER_PIXEL - .025
        cz = GRADE+.092
        def ring(rad, dy):
            return [(px+rad*cos(tau*i/24), py-dy, cz+rad*sin(tau*i/24)) for i in range(24)]
        base, edge, centre = ring(.072, .003), ring(.071,.012), ring(.057,.013)
        for i in range(24):
            j = (i+1)%24
            face((base[i],base[j],edge[j],edge[i]),2)
            face((edge[i],edge[j],centre[j],centre[i]),2)
        face(centre,3)

    mesh = bpy.data.meshes.new('중앙 횡단로 · 동측 방향판과 남쪽 수목함 원판')
    mesh.from_pydata(vertices, [], faces)
    for mat in (rgb_material('90928b'),atlas,rgb_material('9e9c8f'),rgb_material('e1e0cf')):
        mesh.materials.append(mat)
    uv = mesh.uv_layers.new(name='학교 안내판 정면')
    for poly, slot, values in zip(mesh.polygons,slots,uv_faces):
        poly.material_index = slot
        if values:
            for idx, coord in zip(poly.loop_indices,values):
                uv.data[idx].uv = coord
    mesh.update()
    obj = bpy.data.objects.new(mesh.name, mesh)
    collection.objects.link(obj)
    obj.parent = root
    obj.matrix_parent_inverse = root.matrix_world.inverted()
    obj['component_role'] = 'plaza_fixture'
    obj['부위'] = '3호관 현관 방향판 네 장과 횡단로 북단 수목함 두 곳'
    obj['출처'] = SCHOOL
    obj['미확인'] = '학교 사진에서 글자를 읽을 수 없는 방향판은 원본 픽셀을 사용. 뒷면 문구·수목함 원판의 용도 및 다른 면 설치 여부 미확인.'
    root['3호관 중앙 횡단로 시설 사진'] = SCHOOL
    root['광장 2025년 파란 배너 현재 설치 여부'] = '미확인 · 2025년 10월 31일 60주년 행사물. 2026년 존치 사진 미확인.'
