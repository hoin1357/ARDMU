"""5호관 북서 벽돌익. 2025·2026년 인접한 두 공개 거리사진의 공통 입면."""
from collections import defaultdict
from math import hypot

import bpy
from mathutils import Vector

SOURCE = "https://map.kakao.com/?panoid=1213081015&pan=231.2&tilt=5&zoom=0"
CORNER = "https://map.kakao.com/?panoid=1198694128&pan=202.1&tilt=5&zoom=0"
PREFIX = "5호관 북서익 거리사진 · "


def material(label, rgb, roughness, metallic=0):
    name = PREFIX + label
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    linear = tuple(((c / 255 + .055) / 1.055) ** 2.4 for c in rgb) + (1,)
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = linear
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    mat.diffuse_color = linear
    return mat


def apply(roots):
    root = roots["H5"]
    if root.get("북서익 거리사진 판독"):
        return
    old = [o for o in root.children_recursive
           if "북측 서익" in o.get("부위", "") and
           ("인방" in o.get("부위", "") or "확인된 개구" in o.get("부위", ""))]
    collection = (old or [root])[0].users_collection[0]
    for obj in old:
        bpy.data.objects.remove(obj, do_unlink=True)
    rim = material("밝은 알루미늄", (139,148,146), .44, .42)
    hood = material("크림색 인방과 차양", (192,183,162), .64)
    rubber = material("창 둘레 검은 패킹", (49,51,49), .63)
    green = material("롤블라인드가 보이는 청록창", (85,138,127), .37, .09)
    dark_green = material("그늘 쪽 청록창", (68,112,107), .34, .13)
    lite = material("하부 채광창", (77,99,101), .29, .20)
    pipe = material("적갈색 물받이", (113,69,59), .55, .15)
    q = defaultdict(list)
    x0,y0 = -43.62,111.60
    dx,dy = -13.89,3.06
    length = hypot(dx,dy)
    grade = float(root.get("base_z", 12.68))
    rise = float(root.get("eave_z", 24.94))-grade

    def point(u, h, d):
        return Vector((x0+u*dx+d*dy/length, y0+u*dy-d*dx/length, grade+h*rise))

    def box(label, mat, left, right, low, high, rear, front):
        points = [point(u,h,d) for d in (front,rear)
                  for u,h in [(left,low),(right,low),(right,high),(left,high)]]
        for indices in ((0,1,2,3),(7,6,5,4),(4,5,1,0),(3,2,6,7),(0,3,7,4),(1,5,6,2)):
            q[label,mat].append(tuple(points[i] for i in indices))

    # Six separate upper openings, in two groups of three. The street-corner
    # photo shows the first opening hidden by the left edge of the 2026 view.
    bays = ((.021,.158),(.195,.319),(.356,.469),(.545,.654),(.684,.789),(.822,.931))
    for i,(a,b) in enumerate(bays):
        span = b-a
        box("윗창 외틀", rim, a,b,.375,.547,.042,.088)
        box("윗창 안쪽 패킹", rubber, a+.003,b-.003,.379,.544,.088,.095)
        for low,high,mat in ((.381,.409,lite),(.415,.504,green),(.510,.539,dark_green)):
            box("윗창 유리", mat, a+.006,b-.006,low,high,.095,.101)
        for z in (.410,.505):
            box("윗창 두 가로틀", rim, a+.002,b-.002,z,z+.004,.095,.112)
        # The five openings readable in 2026 have a pair or group of short
        # sliding panes below the deep green centre. First far bay is occluded.
        splits = ((),(.50,),(.50,),(.27,.49,.76),(.48,),(.37,.84))[i]
        for t in splits:
            u = a+span*t
            box("아랫미닫이 세로틀", rim, u-.0016,u+.0016,.380,.410,.101,.111)
    for a,b in ((.015,.470),(.540,.938)):
        box("세 창마다 이은 밝은 윗인방", hood, a,b,.547,.561,.035,.18)

    # Only the exposed tops of the low row are reconstructed. A masonry
    # enclosure crosses their bottom half in both source images.
    for a,b,divisions in ((.080,.208,(.60,)),(.402,.592,(.32,.68)),(.673,.772,(.48,)),(.795,.943,(.40,))):
        box("낮은 창의 사진에 보이는 상부", rim, a,b,.169,.235,.045,.089)
        box("낮은 유리", lite, a+.004,b-.004,.171,.230,.090,.100)
        for t in divisions:
            u=a+(b-a)*t
            box("낮은 창 세로틀", rim, u-.002,u+.002,.169,.234,.100,.113)
    for a,b,d in ((.080,.210,.18),(.226,.352,.52),(.400,.597,.21),(.672,.774,.18),(.779,.986,1.05)):
        box("아래층 돌출 차양", hood, a,b,.235,.253,.035,d)
    box("창 사이 붉은 가로 물받이", pipe, .140,.778,.291,.301,.054,.13)
    box("차양 위 밝은 수직 배관", rim, .789,.794,.266,.630,.054,.105)

    inverse = root.matrix_world.inverted()
    for (name,mat),faces in q.items():
        vertices = [inverse @ point for face in faces for point in face]
        me = bpy.data.meshes.new(PREFIX+name)
        me.from_pydata(vertices, [], [tuple(range(i,i+4)) for i in range(0,len(vertices),4)])
        me.materials.append(mat)
        me.update()
        obj = bpy.data.objects.new(PREFIX+name, me)
        collection.objects.link(obj)
        obj.parent = root
        obj["campus_part"] = obj["component_role"] = "facade_detail"
        obj["부위"] = "북측 서익 · "+name
        obj["사진"] = SOURCE
        obj["코너에서 본 사진"] = CORNER
    root["북서익 거리사진 판독"] = "2025.07·2026.08 북서 벽돌익의 6개 윗창·두 인방, 하층 창 상부와 차양. 담장 아래와 실측 깊이는 미확인."

