"""The university's Nodeul Games photo shows the field entrance in Hall 6 bay three."""
from pathlib import Path
from math import hypot, pi, sin, cos

import bpy
import bmesh
from mathutils import Vector

from shot_entrances import FaceParts, finish


SOURCE = 'https://www.dongyang.ac.kr/CrossEditor/binary/images/000047/노들체전08수정_1.jpg'
ASSETS = Path(__file__).parent / 'patrol_h678_assets'
A = Vector((-159.46, 115.03, 0))
B = Vector((-71.51, 95.07, 0))
ALONG = (B-A).normalized()
OUT = Vector((ALONG.y,-ALONG.x,0))
UP = Vector((0,0,1))
BAY = hypot(B.x-A.x,B.y-A.y)/15


def cut_photo_bay(obj, left, right, floor, head, skin):
    mesh=bmesh.new()
    mesh.from_mesh(obj.data)
    mw=obj.matrix_world
    inv=mw.inverted()

    def coord(p):
        v=mw@p-A
        return (v.dot(ALONG),v.dot(OUT),v.z)

    if skin:
        # Only split the field-facing quads. BMesh interpolates the existing UVs.
        for distance,axis in ((left,ALONG),(right,ALONG),(head,UP)):
            faces=[]
            for face in mesh.faces:
                points=[coord(v.co) for v in face.verts]
                u,d,z=zip(*points)
                if max(abs(x) for x in d)<.09 and min(u)<right+.001 and max(u)>left-.001 and min(z)<head+.001:
                    faces.append(face)
            if not faces:break
            geo=set(faces)
            for face in faces:
                geo.update(face.edges)
                geo.update(face.verts)
            bmesh.ops.bisect_plane(mesh,geom=list(geo),dist=.00002,
                                   plane_co=inv@(A+axis*distance),
                                   plane_no=mw.to_3x3().transposed()@axis)
    remove_faces=[]
    for f in mesh.faces:
        u,d,z=coord(f.calc_center_median())
        margin=.12 if not skin else -.0001
        if left-margin<u<right+margin and -.11<d<.42 and floor-.08<z<head+(.05 if not skin else .0001):
            remove_faces.append(f)
    if remove_faces:
        bmesh.ops.delete(mesh,geom=remove_faces,context='FACES')
        mesh.to_mesh(obj.data)
        obj.data.update()
    mesh.free()


def photograph(stem,color,roughness):
    mat=finish(stem,color,roughness,.08)
    tree=mat.node_tree
    if not any(n.type=='TEX_IMAGE' for n in tree.nodes):
        path=ASSETS/(stem+'.jpg')
        bitmap=bpy.data.images.load(str(path),check_existing=True)
        bitmap.pack()
        bitmap.filepath='//patrol_h678_assets/'+path.name
        node=tree.nodes.new('ShaderNodeTexImage')
        node.image=bitmap
        shader=tree.nodes.get('Principled BSDF')
        tree.links.new(node.outputs['Color'],shader.inputs['Base Color'])
        tree.links.new(node.outputs['Color'],shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value=.16
    return mat


def apply_guardrail(roots):
    root=roots['H6']
    if root.get('서쪽 1층 은색 난간'):return
    p=FaceParts(root,A.xy,ALONG.xy)
    metal=finish('농구장 옆 난간 · 밝은 금속','#bebfb1',.36,.48)
    sign=finish('농구장 옆 난간 · 작은 표지판','#d7d5c4',.72)
    # The end returns frame the first two bays. Visible uprights on the right
    # and the western end are registered individually against the window grid.
    west,east=BAY*.10,BAY*2.046
    back,front=.19,1.32
    surface=12.792
    def tube(a,b,r):
        a,b=Vector(a),Vector(b)
        direction=(b-a).normalized()
        side=direction.cross(Vector((0,0,1)) if abs(direction.z)<.99 else Vector((0,1,0))).normalized()
        normal=direction.cross(side).normalized()
        disk=[r*(side*cos(2*pi*i/10)+normal*sin(2*pi*i/10)) for i in range(10)]
        for v,w in zip(disk,disk[1:]+disk[:1]):
            p.quad('농구장 보조출입구 서편 · 은빛 난간',metal,[a+v,a+w,b+w,b+v])
    for f in (0,.066,.618,.699,.779,.856,.928,1):
        u=west+(east-west)*f
        tube((u,front,surface-.08),(u,front,surface+1.00),.021)
    for u in (west,east):
        for d in (back,(back+front)*.5):
            tube((u,d,surface-.08),(u,d,surface+1.00),.021)
    for h in (.24,.48,.72,.985):
        z=surface+h
        tube((west,front,z),(east,front,z),.018)
        for u in (west,east):
            tube((u,back,z),(u,front,z),.018)
    t=west+(east-west)*.783
    p.block('농구장 보조출입구 서편 · 작은 표지판',sign,t-.21,t+.21,front+.018,front+.033,surface+.73,surface+.965)
    p.save()
    root['서쪽 1층 은색 난간']=SOURCE
    root['농구장 쪽 난간 미확인']='양 끝 반환부와 네 가로봉은 현장 사진에 보임. 행사 시설물에 가려진 중간 기둥 배열, 난간 안쪽 깊이와 안내판 글씨는 미확인. 치수는 사진 비례.'
    bpy.context.view_layer.update()


def apply(roots):
    root=roots['H6']
    apply_guardrail(roots)
    if root.get('운동장 세 번째 칸 사진'):return
    floor=float(root['base_z'])
    step=(float(root['eave_z'])-floor)*.96/5
    head=floor+step*.93
    left,right=BAY*2.13,BAY*2.88
    labels={'운동장 면 불투명 하부 패널','창 하부 패널 이음','운동장 면 창 세로 지지대','운동장 면 창유리'}
    skins={'운동장 면 밝은 석재','본체 · 외곽'}
    for obj in list(root.children_recursive):
        label=obj.get('부위')
        if label in labels|skins and obj.type=='MESH':
            cut_photo_bay(obj,left,right,floor,head,label in skins)
    p=FaceParts(root,A.xy,ALONG.xy)
    trim=finish('운동장 문 은색틀','#bcb8a6',.38,.52)
    gasket=finish('운동장 문 기밀재','#4c4b43',.73)
    rightwall=finish('운동장 출입구 회갈색 벽','#827b6e',.82)
    sidejoint=finish('운동장 출입구 벽 이음','#aaa597',.72)
    lid=finish('운동장 출입구 천장','#4f504b',.86)
    tile=finish('운동장 출입구 문턱','#aaa498',.83)
    dark=finish('운동장 출입구 왼쪽 유리','#39352d',.47,.12)
    upper=photograph('h6-field-transom','#514e42',.29)
    door=photograph('h6-field-door','#777367',.33)
    narrow=photograph('h6-field-door-right','#85806e',.34)
    gap=right-left
    def x(f):return left+gap*f
    back=-1.16
    z=floor+.022
    cross=z+.58*(head-z)
    p.quad('운동장 서쪽 세 번째 칸 · 차양 밑천장',lid,[(left,back,head),(right,back,head),(right,.045,head),(left,.045,head)])
    p.quad('운동장 서쪽 세 번째 칸 · 문턱 바닥',tile,[(left,.05,z),(right,.05,z),(right,back,z),(left,back,z)])
    for at in (left,right):
        p.quad('운동장 서쪽 세 번째 칸 · 옆벽',rightwall,[(at,back,z),(at,.045,z),(at,.045,head),(at,back,head)])
    for t in (.33,.70):
        d=back*(1-t)
        p.block('운동장 문 옆벽 · 세로 줄눈',sidejoint,right-.009,right,d-.008,d+.008,z,head)
    p.block('운동장 문 옆벽 · 밝은 사각 테두리',trim,right-.018,right,-.125,.018,z+1.15,z+1.35)
    p.block('운동장 문 옆벽 · 사각판',gasket,right-.024,right-.018,-.107,.001,z+1.17,z+1.33)
    p.front('운동장 문 위 고정창 · 현장 반사',upper,left,right,back+.010,cross,head)
    # The left leaf is open in the event image. The occupied interior is not modelled.
    p.front('운동장 문 왼편 · 어두운 출입구',dark,left,x(.325),back+.012,z,cross)
    free,hinge=(x(.18),back+.56),(x(.306),back+.055)
    p.quad('운동장 문 왼편 · 열린 유리문',dark,[(*free,z+.075),(*hinge,z+.075),(*hinge,cross-.055),(*free,cross-.055)])
    for u,d in (free,hinge):
        p.block('운동장 문 왼편 · 문짝 금속테',trim,u-.018,u+.018,d-.025,d+.025,z+.067,cross-.045)
    u,d=free
    p.block('운동장 문 왼편 · 세로 손잡이',trim,u+.014,u+.044,d+.035,d+.060,z+.72,z+1.22)
    p.front('운동장 중앙문 · 유리',door,x(.32),x(.586),back+.018,z+.085,cross-.049)
    p.front('운동장 중앙문 · 오른쪽 유리',narrow,x(.585),x(.845),back+.018,z+.085,cross-.049)
    p.front('운동장 문 우측 · 고정 유리',narrow,x(.846),right,back+.018,z+.043,cross-.045)
    for f in (0,.325,.584,.847,1):
        u=x(f)
        p.block('운동장 문 · 알루미늄 세로틀',trim,u-.030,u+.030,back+.025,back+.090,z,cross)
        p.block('운동장 문 · 고무 맞댐',gasket,u+.029,u+.041,back+.030,back+.075,z+.04,cross-.035)
    for f in (0,.325,.847,1):
        u=x(f)
        p.block('운동장 고정창 · 은색 세로틀',trim,u-.025,u+.025,back+.025,back+.079,cross,head)
    for level,h in ((z+.054,.052),(cross,.055),(head-.025,.025)):
        p.block('운동장 문 · 가로틀',trim,left,right,back+.028,back+.093,level-h,level+h)
    for f in (.564,.606):
        u=x(f)
        p.block('운동장 중앙문 · 세로 손잡이',trim,u-.014,u+.014,back+.183,back+.213,z+.72,z+1.22)
        for level in (.74,1.20):
            p.block('운동장 중앙문 · 손잡이 받침',trim,u-.014,u+.014,back+.088,back+.20,z+level-.014,z+level+.014)
    # A dark, horizontally opening middle sash sits directly above each opaque panel.
    # Register the five upper bays present in the high-resolution court photograph.
    sash=finish('운동장 고창 · 어두운 개폐 유리','#50504c',.43,.14)
    rail=finish('운동장 고창 · 흑색 금속틀','#3c403d',.4,.34)
    for col in range(5):
        u0,u1=BAY*(col+.13),BAY*(col+.88)
        for row in range(1,5):
            lo=floor+step*(row+.06)
            ht=step*.87
            l,h=lo+ht*.34,lo+ht*.49
            for j in range(4):
                k=u0+(u1-u0)*j/4+.054
                end=u0+(u1-u0)*(j+1)/4-.054
                p.front('농구장 쪽 고창 · 개폐 유리',sash,k,end,.091,l,h)
                for zz in (l,h):
                    p.block('농구장 쪽 고창 · 얇은 가로틀',rail,k,end,.092,.117,zz-.019,zz+.019)
    p.save()
    root['운동장 세 번째 칸 사진']=SOURCE
    root['운동장 출입구 근거']='서쪽 세 번째 칸. 윗층의 황색과 연녹색 패널, 서쪽 모서리, 농구장 위치로 대응. 문·상부 고정창·오른쪽 벽줄눈은 학교 원본에서 확인. 포치 깊이는 사진 비례이며 실측 미확인.'
    bpy.context.view_layer.update()
