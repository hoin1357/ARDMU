"""Field entrance, measured against the photographed threshold in photo 58."""
import bpy
from mathutils import Vector

from shot_pavilion import Entry, mat


def apply_field_porch(roots, entry):
    hall = roots['H8']
    if hall.get('h8_field_porch_58'):
        return
    pieces = [ob for ob in hall.children_recursive if ob.type == 'MESH']
    collection = next(o for o in pieces if o.get('부위') == '정면 돌계단').users_collection[0]
    jamb = entry.width * .757
    door = entry.front + .11
    sign_u, sign_d = jamb - 2.60, door + 3.25
    left_u, right_u = jamb - 3.05, min(jamb + 1.64, entry.width * .91 - .14)
    pier_d = door + 2.72
    old_sign_u = entry.width * (.391 + .134 / 2)
    old_sign_d = entry.front + .67
    old_column_d = entry.front + .482
    floor = .38

    # Keep the original cut-outs, blue face, silver extrusion and foot bolts.
    # Perspective of the two jambs, porch nosings and transverse tactile strip
    # puts its front 3.2–3.6 m ahead and 2.4–2.8 m left of the paired doors.
    sign_parts = {'숫자 아래 받침발', '입체 숫자 8'}
    columns = {'정면 H형 기둥 양날', '정면 H형 기둥 웨브'}
    pipes = {'기둥 옆 굴곡진 노출관', '노출관 이음띠'}
    for ob in pieces:
        name = ob.get('부위', '')
        if name == '숫자 표지 왼쪽 가로 손잡이와 세로살':
            bpy.data.objects.remove(ob, do_unlink=True)
            continue
        if name not in sign_parts | columns | pipes:
            continue
        if ob.data.users > 1:
            ob.data = ob.data.copy()
        inverse = ob.matrix_world.inverted()
        for vertex in ob.data.vertices:
            world = ob.matrix_world @ vertex.co
            offset = world.xy - entry.a
            u, d, h = offset.dot(entry.u), offset.dot(entry.n), world.z - entry.grade
            if name in sign_parts:
                u = sign_u + (u - old_sign_u) * 1.20 / (entry.width * .134)
                d = sign_d + (d - old_sign_d) * .48 / .27
                h = floor + (h - floor) * 1.56 / (entry.height * .40 + .09)
            else:
                old_left = name in columns and u < entry.width * .6
                u += (left_u if old_left else right_u) - entry.width * (.36 if old_left else .84)
                d += pier_d - old_column_d
            vertex.co = inverse @ Vector(entry.xyz(u, d, h))
        ob.data.update()
        if name == '입체 숫자 8' and any('은도장' in m.name for m in ob.data.materials if m):
            ob['component_role'] = 'walk_fixture'
        ob['현장 배치 근거'] = '사진 58번, 8호관 엘베입구와계단 1.75–5.75초'

    # This is the longitudinal gap guard leading from the sign to the glazing.
    # It leaves the photographed tactile line and the whole door width clear.
    detail = Entry(hall)
    rail_u = jamb - 2.03
    start, stop = door + .08, sign_d - .46
    metal = mat('현관 세로 난간 흑갈색 금속', (62, 60, 56), .49, .55)
    label = '운동장 현관 58 · 숫자 뒤 세로 안전난간'
    for z, height, width in ((floor+.035,.033,.047), (floor+1.13,.049,.058)):
        detail.box(label, metal, rail_u-width/2, rail_u+width/2, start, stop, z, z+height)
    for i in range(15):
        d = start + (stop-start) * i/14
        w = .033 if i in (0, 7, 14) else .020
        detail.box(label, metal, rail_u-w/2, rail_u+w/2, d-w/2, d+w/2, floor+.04, floor+1.145)
    # The bent outlet ends above the planter-side drain. A straight narrow
    # pipelike member is visible beside it, without a second bent outlet.
    coated = mat('현관 우측 수직 덮개', (153, 158, 162), .51, .24)
    for z, h, w in ((floor, entry.eave-floor, .080), (.89,.020,.090), (2.42,.020,.090)):
        detail.box('운동장 현관 58 · 기둥 옆 수직 덮개', coated,
                   right_u+.15-w/2, right_u+.15+w/2, pier_d+.02, pier_d+.105, z, z+h)
    grate = mat('현관 빗물받이 철물', (74, 78, 74), .61, .57)
    x, y = right_u + .55, pier_d + .24
    for dx in (-.202, .202):
        detail.box('운동장 현관 58 · 배수 격자', grate, x+dx-.012,x+dx+.012,y-.17,y+.17,.304,.334)
    for i in range(9):
        d = y-.16+i*.04
        detail.box('운동장 현관 58 · 배수 격자', grate, x-.205,x+.205,d-.006,d+.006,.314,.329)
    detail.finish(collection)
    for ob in hall.children_recursive:
        if ob.get('부위') == label:
            ob['component_role'] = 'walk_fence_line'
    hall['h8_field_porch_58'] = True
    bpy.context.view_layer.update()
