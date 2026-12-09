"""Photo-identified parts on the upper school-field entrance of Hall 8."""
from collections import defaultdict
from math import cos, sin, tau
from pathlib import Path

import bpy
from mathutils import Vector

SOURCE = "https://www.dongyang.ac.kr/sites/dmu/images/sub/campus9-1.jpg"
ASSETS = Path(__file__).with_name("shot_envelope_assets")


def mat(name, rgb, rough=.58, metal=0, photo=None):
    label="출입동 · "+name
    m=bpy.data.materials.get(label)
    if m:return m
    c=tuple((v/255/12.92 if v/255<.04045 else ((v/255+.055)/1.055)**2.4) for v in rgb)+(1.,)
    m=bpy.data.materials.new(label);m.diffuse_color=c;m.use_nodes=True
    shader=m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value=c
    shader.inputs["Roughness"].default_value=rough
    shader.inputs["Metallic"].default_value=metal
    if photo:
        tex=m.node_tree.nodes.new("ShaderNodeTexImage")
        tex.image=bpy.data.images.load(str(ASSETS/photo),check_existing=True)
        tex.image.pack()
        m.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    m['사진']=SOURCE
    return m


class Entry:
    def __init__(self,root):
        self.root=root;self.items=defaultdict(list)
        self.a=Vector((-83.78,26.08));b=Vector((-81.68,36.59))
        self.width=(b-self.a).length
        self.u=(b-self.a).normalized();self.n=Vector((self.u.y,-self.u.x))
        self.grade=root['base_z']
        self.height=root['eave_z']-self.grade
        self.eave=self.height*(1-.145)
        rear=Vector((-100.48,29.63))
        self.front=.22*(rear-self.a).dot(self.n)
    def xyz(self,u,d,z):
        q=self.a+u*self.u+d*self.n
        return (q.x,q.y,self.grade+z)
    def quad(self,label,m,p):
        self.items[(label,m)].append([self.xyz(*point) for point in p])
    def box(self,label,m,l,r,b,f,z,Z):
        vs=[(u,d,h) for d in (f,b) for u,h in ((l,z),(r,z),(r,Z),(l,Z))]
        for ids in ((0,1,2,3),(7,6,5,4),(4,5,1,0),(3,2,6,7),(0,3,7,4),(1,5,6,2)):
            self.quad(label,m,[vs[i] for i in ids])
    def finish(self,collection):
        for (label,m),faces in self.items.items():
            name="8호관 상부 · "+label
            points=[Vector(x) for face in faces for x in face]
            center=sum(points,Vector((0,0,0)))/len(points)
            loops=[];i=0
            for face in faces:
                loops.append(tuple(range(i,i+len(face))));i+=len(face)
            mesh=bpy.data.meshes.new(name);mesh.from_pydata([p-center for p in points],[],loops)
            mesh.materials.append(m);mesh.update()
            ob=bpy.data.objects.new(name,mesh);collection.objects.link(ob);ob.parent=self.root
            ob.location=self.root.matrix_world.inverted()@center
            ob['부위']=label;ob['component_role']='facade_detail';ob['campus_part']='facade_detail';ob['학교 정면 사진에서 보이는 부재']=True


def refine_steps(ob,e):
    # Assign the actual photographed riser/tread grain without moving the treads.
    tread=mat('디딤면의 잔돌',(195,177,157),.82,photo='pavilion-tread.jpg')
    riser=mat('분홍갈색 계단 앞돌',(179,152,134),.91,photo='pavilion-riser.jpg')
    mesh=ob.data;mesh.materials.clear();mesh.materials.append(tread);mesh.materials.append(riser)
    uv=mesh.uv_layers.active or mesh.uv_layers.new(name='사진에 맞춘 돌결')
    for face in mesh.polygons:
        flat=abs(face.normal.z)>.7
        face.material_index=0 if flat else 1
        for v,loop in zip(face.vertices,face.loop_indices):
            p=ob.matrix_world@mesh.vertices[v].co
            xy=Vector((p.x,p.y))-e.a
            along=xy.dot(e.u);depth=xy.dot(e.n)
            uv.data[loop].uv=(along/.56,(depth if flat else p.z)/.30)
    ob['표면 사진']=SOURCE


def sign(e):
    # Real front mask: silver extruded body, two rectangular cutouts and rounded corners.
    blue=mat('8 표지 군청색 전면',(18,51,131),.42,.14)
    steel=mat('8 표지 측면 은도장',(134,139,146),.39,.47)
    ox=e.width*.391;W=e.width*.134;H=e.height*.40;z=.47;f=e.front+.67;b=f-.27
    # Outer & inner widths in rectified front silhouette. Coordinates rise from the base.
    profile=[(0,.13,.83),(.025,.075,.895),(.07,.027,.956),(.135,0,.991),
             (.205,0,1),(.255,0,1),(.432,0,1),(.610,0,1),(.755,0,1),(.81,0,1),
             (.90,.028,.99),(.975,.113,.95),(1,.185,.895)]
    holes=[(.255,.432,.285,.790),(.610,.755,.285,.787)]
    def coord(u,h,d):return (ox+u*W,d,z+h*H)
    for (lo,l0,r0),(hi,l1,r1) in zip(profile,profile[1:]):
        opening=next((q for q in holes if lo>=q[0] and hi<=q[1]),None)
        spans=[(l0,r0,l1,r1)] if not opening else [(l0,opening[2],l1,opening[2]),(opening[3],r0,opening[3],r1)]
        for x0,x1,x2,x3 in spans:
            vertices=[(x0,lo),(x1,lo),(x3,hi),(x2,hi)]
            for d,m in ((f,blue),(b,steel)):
                q=[coord(x,y,d) for x,y in vertices];e.quad('입체 숫자 8',m,q if d==f else list(reversed(q)))
        for lowx,highx,flip in ((l0,l1,1),(r0,r1,-1)):
            pair=[coord(lowx,lo,b),coord(lowx,lo,f),coord(highx,hi,f),coord(highx,hi,b)]
            e.quad('입체 숫자 8',steel,pair[::flip])
    for lo,hi,left,right in holes:
        corners=[(left,lo),(left,hi),(right,hi),(right,lo)]
        for p,q in zip(corners,corners[1:]+corners[:1]):
            e.quad('입체 숫자 8',steel,[coord(*p,f),coord(*q,f),coord(*q,b),coord(*p,b)])
    for h,l,r in (profile[0],profile[-1]):
        e.quad('입체 숫자 8',steel,[coord(l,h,f),coord(r,h,f),coord(r,h,b),coord(l,h,b)])
    for u in (.22,.85):
        x=ox+W*u;e.box('숫자 아래 받침발',steel,x-.045,x+.045,b+.03,f-.04,.378,z)


def apply(roots):
    root=roots['H8']
    if root.get('출입동 사진 정합'):return
    e=Entry(root)
    parts={o.get('부위'):o for o in root.children_recursive}
    steps=parts['정면 돌계단'];collection=steps.users_collection[0]
    refine_steps(steps,e)
    # Replace just three existing groups with geometry inside their original envelopes.
    for name in ('현관 파란 숫자 8','숫자 표지 금속 옆면','정면 금속 기둥'):
        if parts.get(name):bpy.data.objects.remove(parts[name],do_unlink=True)
    sign(e)
    cap=mat('기둥 회갈색 플랜지',(132,128,125),.45,.47)
    dark=mat('짙은 금속 줄눈',(105,98,87),.59,.18)
    lamp=mat('원형 매입등 면',(222,213,184),.53,.09)
    for x in (.36*e.width,.84*e.width):
        # The photo resolves the broad front flange, slender central web and second lip.
        for d in (e.front+.379,e.front+.584):
            e.box('정면 H형 기둥 양날',cap,x-.134,x+.134,d-.016,d+.016,.325,e.eave)
        e.box('정면 H형 기둥 웨브',cap,x-.014,x+.014,e.front+.38,e.front+.584,.325,e.eave)
    lightframe=mat('유리문의 짙은 금속틀',(58,63,59),.39,.44)
    left,right=.545*e.width,.855*e.width
    plane=e.front+.10
    # Shadowed door visible beside sign; surround and one separate closed leaf frame.
    a=left+(right-left)*.54;b=left+(right-left)*.83
    sill=.391;head=.35+(e.eave-.35)*.70
    for u in (a,b):
        e.box('사진의 출입문 바깥틀',lightframe,u-.028,u+.028,plane,plane+.097,sill,head)
    for h in (sill,head):
        e.box('사진의 출입문 바깥틀',lightframe,a,b,plane,plane+.097,h-.024,h+.024)
    for u in (a+.055,b-.055):
        e.box('닫힌 문짝의 안틀',lightframe,u-.017,u+.017,plane+.063,plane+.106,sill+.055,head-.06)
    # Canopy panel joints and the five small circular downlights visible in the official photo.
    for u in (.20,.42,.63,.82):
        x=e.width*u;e.box('하부 천장 금속 판이음',dark,x-.008,x+.008,e.front,-.01,e.eave-.008,e.eave)
    for d in (.34,.65):
        e.box('하부 천장 금속 판이음',dark,.04,e.width-.035,e.front*d-.007,e.front*d+.007,e.eave-.009,e.eave)
    for u,d in ((.29,.29),(.66,.30),(.79,.30),(.50,.83),(.67,.85)):
        x,offset=e.width*u,e.front*d
        p=[(x+.067*cos(i*tau/20),offset+.067*sin(i*tau/20),e.eave-.013) for i in range(20)]
        e.quad('사진에 보이는 원형 매입등',lamp,p)
    seam=mat('석재 이음 그림자',(133,116,100),.92)
    for i in range(4):
        z=.095*(i+1);d=.15+(3-i)*.31
        # A few staggered vertical block joints clearly cross each step riser.
        u=.09*e.width+.47+(i%2)*.39
        while u<.91*e.width-.11:
            e.box('돌계단 앞쪽 세로 줄눈',seam,u-.008,u+.008,d+.001,d+.004,z-.089,z-.004)
            u+=1.24
    e.finish(collection)
    root['출입동 사진 정합']=SOURCE
    root['상부 출입동 마감']='학교 현장 사진에서 계단의 분홍갈색 석립과 이음, H형 기둥, 차양 밑 금속 판줄과 매입등·닫힌 유리문 프레임 및 파란 표지의 두 뚫린 칸을 판독. 가려진 등 배치와 문 뒤쪽은 미확인.'
