"""광장 시계 근접 사진에서 보이는 앞면 부품. 기둥과 화단 위치는 기존 측량에 따른다."""
from math import cos, sin, tau

import bpy


SOURCE = 'https://m.blog.naver.com/money1950/224062473501'
NOTE = '2025.10.31 지상 사진의 정면을 따라 제작. 숨은 지지부 깊이와 실측 두께는 모름.'
DETAIL = '광장 시계 · 앞면 테두리와 바늘 세부'


def material(name, rgb, metal, rough):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    def channel(c):
        value = c / 255
        return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4
    color = tuple(channel(c) for c in rgb) + (1,)
    mat.diffuse_color = color
    shader.inputs['Base Color'].default_value = color
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    return mat


def apply(scene, roots):
    if scene.objects.get(DETAIL):
        return
    dial = scene.objects.get('광장 시계 · 푸른 문자판')
    plaque = scene.objects.get('광장 시계 · 푸른 명패')
    hands = scene.objects.get('광장 시계 · 사진 속 바늘')
    if not (dial and plaque and hands):
        raise ValueError('광장 시계의 원래 앞면을 찾을 수 없습니다.')
    front, y, z = dial.location
    # This mesh is aligned to its original SITE parent, as are the dial and badge.
    badge_x = plaque.location.x + max(v.co.x for v in plaque.data.vertices)
    badge_z = plaque.location.z
    vertices, faces, slots = [], [], []
    def patch(points, mat):
        n = len(vertices)
        vertices.extend(points)
        faces.append(tuple(range(n, len(vertices))))
        slots.append(mat)

    def ring(cz, profiles):
        rows = [[(front + depth, y + sy*w, cz + sz*h)
                 for sy, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                for depth, w, h, _ in profiles]
        for i in range(1, len(rows)):
            outer, inner = rows[i-1], rows[i]
            for j in range(4):
                k = (j + 1) % 4
                patch((outer[j], outer[k], inner[k], inner[j]), profiles[i][3])

    # The pictured square clock case has a bright outer lip and a recessed dial.
    # The thinner sign border surrounds the blue plaque on all four sides.
    ring(z, [(-.005,.491,.485,0),(.015,.491,.485,0),(.022,.479,.473,1),
             (.021,.465,.459,0),(.004,.456,.450,2)])
    offset = badge_x - front
    ring(badge_z, [(offset-.004,.480,.150,0),(offset+.007,.480,.150,0),
                   (offset+.011,.474,.144,1),(offset+.006,.462,.136,0)])

    # The photograph shows diagonal metal lips below the left and right of the sign.
    # Stop where the pieces disappear behind the central upright in this view.
    for sign in (-1,1):
        tip = (front-.09, y+sign*.24, badge_z-.155)
        heel = (front-.14, y+sign*.115, badge_z-.253)
        patch((tip, heel, (heel[0],heel[1]+sign*.015,heel[2]-.009),
               (tip[0],tip[1]+sign*.018,tip[2])),2)

    # The existing hands preserve the photographed angles. Their top ridges catch
    # light while the existing dark face underneath supplies the visible edge.
    for angle, reach, width in ((-.479*tau/2,.300,.010),(.179*tau,.248,.014)):
        dy, dz = sin(angle), cos(angle)
        def p(r, side, depth):
            return (front+depth,y+r*dy+side*dz,z+r*dz-side*dy)
        tail = p(-.040,0,.024)
        tip = p(reach,0,.025)
        left, right = p(.040,-width,.025), p(.040,width,.025)
        ridge = p(.050,0,.032)
        patch((tail,right, ridge),0)
        patch((tail,ridge,left),1)
        patch((ridge,right,tip),0)
        patch((ridge,tip,left),1)
    hub = [(front+.035,y+.019*cos(i*tau/24),z+.019*sin(i*tau/24)) for i in range(24)]
    patch(hub,2)
    mesh = bpy.data.meshes.new(DETAIL)
    mesh.from_pydata(vertices, [], faces)
    for mat in (material('광장 시계 · 전면 은회색 금속',(165,171,170),.52,.31),
                material('광장 시계 · 테두리의 밝은 모서리',(205,207,201),.58,.28),
                material('광장 시계 · 테두리 안쪽 금속',(75,78,79),.43,.42)):
        mesh.materials.append(mat)
    mesh.polygons.foreach_set('material_index', slots)
    mesh.update()
    obj = bpy.data.objects.new(DETAIL, mesh)
    dial.users_collection[0].objects.link(obj)
    obj.parent = dial.parent
    obj['부위'] = dial.get('부위','서쪽 화단과 광장 시계탑')
    obj['사진 근거'] = SOURCE
    obj['표현 범위'] = NOTE
    return obj
