"""Hanbyeot courtyard on the library's west side, visited on 2025-10-31."""
from math import cos, sin, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector

from campus_dem import ground_z
from patrol_hqlib import Piece
from tree_shrubs import greenery_material
from tree_detail import TreeMesh, material as tree_material
from trees_faculty import child
from pine_pads import pad
from v7_vista_assets import dome

PHOTO = 'https://m.blog.naver.com/money1950/224062473501'
VIDEO = 'https://www.youtube.com/watch?v=34GkgoJ5cNw&t=48s'
AIR = 'https://smap.seoul.go.kr/ (2025년 25cm 정사영상)'
BOOK = 'https://www.dongyang.ac.kr/bbs/dmu/758/61351/download.do#page=19'
EVIDENCE = PHOTO + ' 사진 13·15·16 / ' + VIDEO + ' 48–56초 / ' + BOOK + ' / ' + AIR
NOTE = '위치는 항공사진 윤곽, 높이·부재 굵기는 현장사진 비례. 차양 내부와 지하 구조, 돔 밖 교외 원경은 미확인.'
MARK = '한볕뜰 서쪽면 현장사진 2025'
GRADE = 12.92


def surface(name, rgb, roughness, metal=0):
    name = '한볕뜰 · ' + name
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    values = [v / 255 for v in rgb]
    mat.diffuse_color = tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in values) + (1,)
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = mat.diffuse_color
    shader.inputs['Roughness'].default_value = roughness
    shader.inputs['Metallic'].default_value = metal
    return mat


def piece(root, name):
    part = Piece(root, name)
    part.name = '한볕뜰 · ' + name
    return part


def install(part, role='exterior_detail'):
    obj = part.finish(NOTE, role)
    obj['사진 근거'] = EVIDENCE
    obj['미확인'] = NOTE
    return obj


def timber_material():
    mat = surface('홈이 파인 목재 상판 현장사진', (157,132,103), .83)
    shader = mat.node_tree.nodes.get('Principled BSDF')
    if not shader.inputs['Base Color'].is_linked:
        path = Path(__file__).with_name('v7_vista_assets') / 'bench-cap.jpg'
        tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(str(path), check_existing=True)
        tex.image.pack()
        tex.image.filepath = '//v7_vista_assets/bench-cap.jpg'
        mat.node_tree.links.new(tex.outputs['Color'], shader.inputs['Base Color'])
    return mat


def level_existing_deck_ground(land):
    # City DEM includes returns from the roof and planting. Only suppress the
    # resulting hump beneath the well-defined, horizontal photographed deck.
    for obj in land.children_recursive:
        if obj.type != 'MESH' or '지면 ·' not in (obj.name + str(obj.get('부위',''))):
            continue
        matrix = obj.matrix_world.copy()
        inv = matrix.inverted_safe()
        bounds = [matrix @ Vector(corner) for corner in obj.bound_box]
        if min(p.x for p in bounds) > -4 or max(p.x for p in bounds) < -18:
            continue
        changed = False
        for v in obj.data.vertices:
            q = matrix @ v.co
            if -17.3 < q.x < -4.1 and 18.75 < q.y < 32.3 and GRADE < q.z < GRADE + 2:
                fade = min(1, (-4.1-q.x)/1.1, (q.x+17.3)/1.1, (q.y-18.75)/.6, (32.3-q.y)/1.1)
                q.z -= (q.z - GRADE) * max(0, fade)
                v.co = inv @ q
                changed = True
        if changed:
            obj.data.update()


def deck(root):
    top = timber_material()
    edge = surface('데크 정면 옅은 목재', (160,136,107), .85)
    # Ortho crop: timber footprint extends slightly beyond the white roof
    # at all four corners and has a narrow south-side bench return.
    floor = piece(root, '쉼터 바닥과 목재 단')
    z = GRADE + .25
    floor.prism(-14.94,-5.96,19.96,30.46,GRADE-.08,z,edge,top)
    floor.prism(-18.26,-14.94,19.96,21.25,GRADE-.07,z,edge,top)
    floor.prism(-15.26,-14.94,21.25,30.46,GRADE-.07,GRADE+.125,edge,top)
    install(floor, 'walk_step')
    return z


def shelter(root, z):
    metal = surface('쉼터 회갈색 금속', (111,110,99), .43, .43)
    underside = surface('지붕 아래 그늘진 금속', (116,113,103), .65, .27)
    cap = surface('항공사진의 밝은 차양 상면', (211,210,202), .72, .18)
    # Four longitudinal spans along Y. In photo 13 the near row is at
    # u ≈ 56, 170, 274, 369, 454. Aisles between posts must remain walkable.
    x0,x1 = -12.89,-8.20
    y0,y1 = 20.23,29.92
    roof_z = z + 3.17
    posts = piece(root, '쉼터 열린 기둥열')
    rim = piece(root, '얇은 차양과 가로보')
    for i in range(5):
        y = y0 + .12 + i*(y1-y0-.24)/4
        for x in (x0+.12,x1-.12):
            posts.tube((x,y,z),(x,y,roof_z),.047,metal,12)
        rim.prism(x0,x1,y-.037,y+.037,roof_z-.054,roof_z+.018,metal)
    install(posts, 'walk_post')
    rim.prism(x0,x1,y0,y1,roof_z+.015,roof_z+.099,metal,cap)
    rim.face([(x0,y1,roof_z+.014),(x1,y1,roof_z+.014),(x1,y0,roof_z+.014),(x0,y0,roof_z+.014)], underside)
    for x in (x0,x1-.072):
        rim.prism(x,x+.072,y0,y1,roof_z-.095,roof_z+.017,metal)
    install(rim)


def south_edge(root):
    # The thin, straight wooden line and the planted bed run west from the
    # deck, then disappear in tree cover. Stop at their last readable trace.
    x0,x1 = -31.25,-6.72
    y = 18.79
    wood = timber_material()
    edge = surface('데크 정면 옅은 목재', (160,136,107), .85)
    steel = surface('낮은 경계 난간의 은빛 케이블', (152,153,142), .38, .48)
    cap = surface('식재대 바깥 손스침', (156,155,148), .53,.34)
    cement = surface('수목 뒤 어두운 턱', (95,91,82), .91)
    shrub = greenery_material('한볕뜰 · 낮은 생울타리 잎', 'hedge_broadleaf.jpg')
    soil = surface('남쪽 식재대 흙', (86,77,60), .94)
    bed = piece(root, '직선 식재대의 윗면과 외곽 턱')
    y0,y1=16.63,18.82
    bed.face([(x0,y0,GRADE+.13),(x1,y0,GRADE+.13),(x1,y1,GRADE+.13),(x0,y1,GRADE+.13)],soil)
    # Close only the planted edge against the existing city terrain; the
    # narrow lip is visible in photographs, its buried structure is unknown.
    outline=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
    for start,end in zip(outline,outline[1:]+outline[:1]):
        a,b=Vector(start),Vector(end)
        n=max(1,round((b-a).length/1.5))
        for j in range(n):
            u,v=a.lerp(b,j/n),a.lerp(b,(j+1)/n)
            bed.face([(*u,min(ground_z(*u)-.20,GRADE-.03)),(*v,min(ground_z(*v)-.20,GRADE-.03)),
                      (*v,GRADE+.13),(*u,GRADE+.13)],soil)
    bed.prism(x0,x1,16.53,16.74,GRADE-.02,GRADE+.95,cement)
    install(bed,'walk_planting')
    top = GRADE + .29
    bench = piece(root, '쉼터와 이어지는 긴 목재 걸침턱')
    bench.prism(x0,x1,y,y+.62,GRADE-.18,top,edge,wood)
    install(bench,'walk_step')
    # The circulated band of wire is separate from the broad handrail at
    # the outer boundary. Both have a different height/depth in photo 15.
    line = piece(root, '목재 턱 뒤 낮은 케이블 난간')
    for i in range(13):
        x=x0+.09+(x1-x0-.18)*i/12
        line.tube((x,y+.022,GRADE+.09),(x,y+.022,GRADE+1.08),.014,steel,8)
    for h,r in ((.41,.008),(.68,.008),(1.055,.018)):
        line.tube((x0+.09,y+.022,GRADE+h),(x1-.09,y+.022,GRADE+h),r,steel,8)
    install(line,'walk_fence_line')
    outer = piece(root,'바깥 경계의 굵은 수평 손스침')
    outer.tube((x0,16.63,GRADE+1.37),(x1,16.63,GRADE+1.37),.069,cap,14)
    for i in range(10):
        x=x0+.12+(x1-x0-.24)*i/9
        outer.tube((x,16.63,GRADE+.93),(x,16.63,GRADE+1.34),.025,cap,8)
    install(outer)
    hedge = piece(root,'난간 아래 이어지는 전정 관목')
    rim = []
    for i in range(54):
        x=x0+(x1-x0)*i/53
        h=GRADE+.78+.047*sin(i*.79)+.03*sin(i*2.1)
        ring=[(x,17.57,GRADE+.12),(x,17.50,h-.13),(x,17.64,h+.012),
              (x,18.45,h),(x,18.61,h-.11),(x,18.58,GRADE+.12)]
        if rim:
            for j in range(5):
                hedge.face([rim[j],ring[j],ring[j+1],rim[j+1]],shrub)
        else:
            hedge.face(ring,shrub)
        rim = ring
    hedge.face(list(reversed(rim)),shrub)
    install(hedge)


def lawn_and_seats(root):
    turf = next((m for m in bpy.data.materials if m.name.startswith('보행면 · 광장 천연잔디')),None)
    if turf is None:
        turf = surface('풀밭', (106,118,69), .92)
    # Turf/apron seam follows the orthophoto's bent western margin.
    border = [(-32,19.43),(-5.95,19.43),(-5.95,33.42),(-9.96,33.42),
              (-12.44,32.92),(-14.28,31.83),(-16.70,28.82),(-19.15,24.68),
              (-21.83,21.58),(-23.7,20.47),(-32,20.12)]
    lawn = piece(root,'나무턱 안쪽 풀밭')
    lawn.face([(*p,GRADE+.035) for p in border],turf)
    for a,b in zip(border,border[1:]+border[:1]):
        lawn.face([(*a,min(ground_z(*a)-.10,GRADE-.04)),(*b,min(ground_z(*b)-.10,GRADE-.04)),
                   (*b,GRADE+.035),(*a,GRADE+.035)],turf)
    install(lawn,'walk_surface')
    stone = surface('회백색 각석 좌석', (184,180,167), .86)
    pale = surface('밝은 각석 윗면', (204,199,183), .83)
    # Only the separate pale markers on the western lawn line that recur in
    # the student paper and the 2025 visit. Their long axes cannot be surveyed.
    for i,(x,y) in enumerate(((-19.83,20.14),(-18.42,22.28),(-16.80,25.94),
                               (-15.69,27.51),(-14.2,30.13),(-11.72,31.51))):
        s=piece(root,'풀밭 각석 좌석 '+str(i+1))
        s.prism(x-.25,x+.25,y-.25,y+.25,GRADE+.028,GRADE+.49,stone,pale)
        install(s,'walk_fixture')


def shelter_furniture(root, floor_z):
    # Both camera dates show the white open-frame seats under the roof.
    # Separate the groups so a later survey can move them independently.
    enamel=surface('옥외 가구 흰색 금속', (207,205,191), .56, .20)
    tabletop=surface('옥외 탁자 밝은 상판', (206,204,189), .79)
    for i,y in enumerate((21.53,23.78,26.26,28.65)):
        x=-10.68
        t=piece(root,'차양 밑 탁자 '+str(i+1))
        t.prism(x-.37,x+.37,y-.32,y+.32,floor_z+.685,floor_z+.714,enamel,tabletop)
        for u in (-1,1):
            for v in (-1,1):
                t.tube((x+u*.31,y+v*.27,floor_z+.012),(x+u*.265,y+v*.23,floor_z+.685),.013,enamel,8)
        install(t,'walk_fixture')
        for j,side in enumerate((-1,1)):
            c=piece(root,'차양 밑 의자 '+str(i+1)+'-'+str(j+1))
            cx=x+side*.66
            def local(depth,across,z):
                return (cx+side*depth,y+side*across,floor_z+z)
            for a in (-.206,.206):
                for b in (-.18,.18):
                    c.tube(local(a*1.13,b*1.12,.012),local(a,b,.424),.012,enamel,8)
                c.tube(local(a,-.18,.424),local(a,.18,.424),.012,enamel,8)
            for b in (-.18,.18):
                c.tube(local(-.206,b,.424),local(.206,b,.424),.012,enamel,8)
                c.tube(local(.206,b,.424),local(.269,b,.772),.012,enamel,8)
            c.tube(local(.269,-.18,.772),local(.269,.18,.772),.012,enamel,8)
            for k in range(6):
                b=-.137+k*.0547
                c.tube(local(.206,b,.435),local(.269,b,.765),.005,enamel,6)
                c.tube(local(-.196,b,.430),local(.206,b,.430),.006,enamel,6)
            obj=install(c,'walk_fixture')
            obj['가구 배치']='현장사진 두 시기에 보이는 흰 금속 가구 유형. 접이·이동 가능한 의자의 정확한 위치와 전체 수량 미확인.'


def planted_trees(land):
    # Reprojected from the library west wall and the registered shelter.
    # The 2025 visit (13 / 15) and student paper (p.19) both show this row.
    # Fixed observations are the order, the soil strip and the crown heights.
    # Individual twig layouts are a surface representation, not surveyed data.
    bark = tree_material('수목 · 세로 결 껍질','bark.jpg')
    leaves = tree_material('수목 · 광장 실사 잔가지와 잎','foliage.png',True,'foliage_normal.jpg')
    needles = tree_material('수목 · 전정한 바늘잎','needle_spray.png',True)
    pads = tree_material('수목 · 바늘잎 속의 촘촘한 잎송이','needle_pad.png',True)
    profiles = [(-10.2,3.78,.93,False),(-12.25,3.94,1.12,False),
                (-15.15,5.13,1.98,True),(-17.03,3.89,1.29,False),
                (-19.18,4.24,1.32,False),(-21.36,3.53,1.10,False)]
    mesh=TreeMesh()
    for idx,(x,height,spread,broad) in enumerate(profiles):
        rng=Random(7690+idx)
        base=Vector((x,17.23,GRADE+.10))
        sway=Vector((rng.uniform(-.18,.18),rng.uniform(-.14,.14),0))
        def axis(t):
            return base+Vector((0,0,height*t))+sway*t+Vector((.052*sin(t*6+idx)*t,0,0))
        path=[axis(t) for t in (0,.035,.25,.51,.75,.97)]
        mesh.stem(path,[.129,.114,.096,.073,.047,.014],9)
        levels=(.45,.61,.77,.90) if broad else (.31,.49,.68,.87)
        for j,level in enumerate(levels):
            count=4 if broad else 3
            for k in range(count):
                angle=k*tau/count+j*1.82+idx+ rng.uniform(-.19,.19)
                reach=spread*(.68 if j<3 else .38)*rng.uniform(.79,1.14)
                radial=Vector((cos(angle),sin(angle),0))
                a=axis(level-.12)
                mid=axis(level-.07)+radial*(reach*.58)
                end=axis(level)+radial*reach
                mesh.stem([a,mid,end],[.043,.026,.009],6)
                rw=spread*(.62 if j<3 else .49)
                pad(mesh,rng,end,angle,rw,rw*(.75 if broad else .87),height*(.073 if broad else .09),1 if broad else 2)
    ob=child(land,'한볕뜰 · 도서관 서측 경계 수목열',Vector((-15,17.23,GRADE)))
    mesh.replace(ob,(bark,leaves,needles,pads))
    ob['사진 근거']=EVIDENCE
    ob['미확인']='광장 쪽에서 확인된 전정수와 넓게 퍼진 나무의 순서·높이 비례. 줄기 중심은 화단 안 사진 투영 근사. 수종·옆면과 세부 가지 방향은 미확인.'


def apply(roots):
    root = roots['SITE']
    dome.apply(roots)
    if not root.get(MARK):
        level_existing_deck_ground(roots['LAND'])
        z = deck(root)
        shelter(root,z)
        shelter_furniture(root,z)
        south_edge(root)
        lawn_and_seats(root)
        planted_trees(roots['LAND'])
        root[MARK] = EVIDENCE
    from exterior_library_photo_geometry import refit_hanbyeot
    refit_hanbyeot(root)
