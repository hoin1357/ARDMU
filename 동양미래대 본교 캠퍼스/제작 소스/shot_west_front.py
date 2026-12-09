"""Photographed street frontage of Hall 8's rooftop sports deck.

Two sightlines determine the public elevation. The 2018 head-on image resolves
the exposed window fins and recessed glazing, the October 2025 front photograph
locates each sign. The university's side view (printed p.33) resolves the stone
treads, landing, overhanging balcony and rails hidden in the frontal approach.
All horizontal distances are in the same surveyed wall frame as facade_68.
"""
from collections import defaultdict
from math import cos, hypot, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector
from campus_mesh import rgb_material
from facade_68 import Face

ASSETS = Path(__file__).parent / 'shot_envelope_assets'
SCHOOL = 'https://www.dongyang.ac.kr/bbs/dmu/758/61351/download.do#page=18'
STREET = 'https://m.blog.naver.com/money1950/224062473501'
EARLY = 'https://blog.naver.com/kmu2333/221381375104'
ORTHO = 'https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_drone_25cm_2025/10/542/479.jpg'
GRADE = -.78
FRONT = Face((-122.2,41.1),(-100.4,36.1))


def finish(tone):
    if tone.startswith('#'):
        return rgb_material(tone)
    key='8호관 서문 사진 · '+tone
    mat=bpy.data.materials.get(key)
    if mat: return mat
    mat=bpy.data.materials.new(key)
    mat.use_nodes=True
    surf=mat.node_tree.nodes.get('Principled BSDF')
    surf.inputs['Roughness'].default_value=.29 if 'glass' in tone or 'window' in tone else .54
    surf.inputs['Metallic'].default_value=.08 if 'glass' in tone or 'window' in tone else .03
    tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
    im=bpy.data.images.load(str(ASSETS/('west-'+tone+'.png')),check_existing=True)
    im.pack()
    tex.image=im
    mat.node_tree.links.new(tex.outputs['Color'],surf.inputs['Base Color'])
    if tone=='school' and im.channels==4:
        mat.node_tree.links.new(tex.outputs['Alpha'],surf.inputs['Alpha'])
        if hasattr(mat,'surface_render_method'): mat.surface_render_method='DITHERED'
    return mat


class FrontMesh:
    def __init__(self,root,collection):
        self.root=root
        self.collection=collection
        self.parts=defaultdict(lambda: [[],[],[]])

    def face(self,name,xyz,mat,uv=None):
        points,polys,uvs=self.parts[name,mat]
        start=len(points)
        points.extend(FRONT.point(x,y,z) for x,y,z in xyz)
        polys.append(tuple(range(start,len(points))))
        uvs.extend(uv or [(0.,0.)]*len(xyz))

    def plane(self,name,s0,s1,n,z0,z1,mat,tile=(0,1)):
        self.face(name,[(s0,n,z0),(s1,n,z0),(s1,n,z1),(s0,n,z1)],mat,
                  [(tile[0],0),(tile[1],0),(tile[1],1),(tile[0],1)])

    def box(self,name,s0,s1,n0,n1,z0,z1,mat):
        corners=[(s,n,z) for z in (z0,z1) for s,n in ((s0,n0),(s1,n0),(s1,n1),(s0,n1))]
        for ids in ((0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)):
            self.face(name,[corners[i] for i in ids],mat)

    def tube(self,name,a,b,r,mat):
        a,b=Vector(a),Vector(b)
        axis=(b-a).normalized()
        side=axis.cross(Vector((0,0,1)) if abs(axis.z)<.9 else Vector((1,0,0))).normalized()
        other=axis.cross(side)
        rims=[[tuple(end+r*(cos(i*pi/4)*side+sin(i*pi/4)*other)) for i in range(8)] for end in (a,b)]
        for i in range(8):
            j=(i+1)%8
            self.face(name,[rims[0][i],rims[1][i],rims[1][j],rims[0][j]],mat)

    def save(self):
        for (label,tone),(points,faces,uvs) in self.parts.items():
            origin=Vector(tuple((min(p[i] for p in points)+max(p[i] for p in points))*.5 for i in range(3)))
            mesh=bpy.data.meshes.new('서문 · '+label)
            mesh.from_pydata([Vector(p)-origin for p in points],[],faces)
            mesh.materials.append(finish(tone))
            if not tone.startswith('#'):
                layer=mesh.uv_layers.new(name='현장 사진 표면')
                for slot,uv in zip(layer.data,uvs): slot.uv=uv
            mesh.update()
            ob=bpy.data.objects.new('8호관 · 서문 '+label,mesh)
            ob.parent=self.root
            ob.location=self.root.matrix_world.inverted()@origin
            self.collection.objects.link(ob)
            ob['부위']='서문 '+label
            ob['component_role']='facade_detail'
            ob['campus_part']='facade_detail'
            ob['사진']=STREET+' | '+SCHOOL


def glazing(m,h):
    width=FRONT.length
    for key,a,b in [('lower',.342,.578),('upper',.67,.876)]:
        low,high=GRADE+a*h,GRADE+b*h
        for i in range(18):
            left=width*(.018+.974*i/18)
            right=width*(.018+.974*(i+1)/18)
            m.plane('줄창의 건너편 반사 '+key,left+.037,right-.037,.006,low+.035,high-.035,'glass-'+key,(i/18,(i+1)/18))
            # Actual fins stand proud of the pane. Only upper and lower row's shell
            # and long edge need shadows; individual hidden screws are unknown.
            m.box('은회색 세로 돌출날',left-.024,left+.024,.028,.196,low+.025,high-.025,'#7e8382')
            m.box('은회색 돌출날 앞턱',left-.029,left+.029,.186,.206,low+.03,high-.03,'#abb0ab')
    m.plane('파란 학교 마크와 양각 글씨',width*.066,width*.389,.052,GRADE+h*.885,GRADE+h*.973,'school')
    for label,start,end,mat in [('서브웨이 녹색 간판',.161,.348,'sub'),('국민은행 외부 간판',.348,.522,'bank'),('편의점 외부 간판',.522,.644,'store')]:
        m.box(label+' 바탕',width*start,width*end,.045,.125,GRADE+h*.273,GRADE+h*.34,'#474947')
        m.plane(label,width*start,width*end,.128,GRADE+h*.273,GRADE+h*.34,mat)
    m.plane('주차 가능 높이 표기',width*.108,width*.235,.037,GRADE+h*.27,GRADE+h*.34,'parking')


def arcade(m,deck):
    width=FRONT.length
    top=GRADE+(deck-GRADE)*.303
    stone='#c8c4b6'
    # Keep the inside closed by the photographed back glazing, outside pillars
    # and soffit retain true parallax as a visitor moves along the building.
    m.box('두 층과 1층 상인방',0,width,-.27,-.036,top,deck,stone)
    for a,b in ((0,.026),(.962,1)):
        m.box('측벽 끝',a*width,b*width,-1.05,-.036,GRADE,top,stone)
    m.box('아케이드 천장',0,width,-1.24,-.045,top-.045,top,'#c2bdab')
    m.box('아케이드 안쪽 바닥',.015*width,.966*width,-1.26,-.01,GRADE-.08,GRADE+.025,'#a8a597')
    for i,(l,r) in enumerate(((.025,.25),(.267,.53),(.553,.865),(.889,.966))):
        mat='lower-window' if i in (0,2) else 'lower-window-east'
        m.plane('아케이드 안쪽 유리 '+str(i+1),l*width,r*width,-1.18,GRADE+.06,top-.06,mat)
        for fraction in (0,.33,.67,1):
            x=width*(l+(r-l)*fraction)
            m.box('후퇴한 유리 세로 프레임',x-.026,x+.026,-1.19,-1.13,GRADE+.06,top-.06,'#555954')
        m.box('후퇴한 문 상부 프레임',l*width,r*width,-1.19,-1.12,top-.59,top-.55,'#636560')
    for y in (.13,1.04):
        m.tube('저층 경사로 가로 난간',(width*.64,y,GRADE+.96),(width*.86,y,GRADE+.96),.033,'#a3a4a0')
        for z in (.33,.64):
            m.tube('저층 경사로 난간 속살',(width*.64,y,GRADE+z),(width*.86,y,GRADE+z),.012,'#9e9e98')
        for u in (.64,.71,.78,.86):
            m.tube('저층 경사로 난간 기둥',(width*u,y,GRADE+.01),(width*u,y,GRADE+.96),.026,'#92948e')
    m.tube('저층 경사로 난간 꺾임',(width*.86,.13,GRADE+.96),(width*.86,1.04,GRADE+.96),.033,'#a3a4a0')


def stairs(m):
    # School road-side image: lower flight nearest its camera and the landing by
    # the right end of the glazed wall. Bounds estimated on this facade's plane.
    start,end=16.8,22.3
    inner,outer=3.72,6.47
    land=3.43
    count=21
    for i in range(count):
        x0=start+(end-start)*i/count
        x1=start+(end-start)*(i+1)/count
        z=GRADE+(i+1)*(land-GRADE)/count
        m.box('외부 계단 돌 디딤',x0,x1,inner,outer,GRADE-.025,z,'#b8aa94')
        m.box('외부 계단 앞코',x0-.014,x0+.055,inner+.016,outer-.016,z-.023,z+.004,'#d5c9b8')
    m.box('외부 계단 중간참',end,end+1.2,inner,outer,land-.18,land,'#b9b4a9')
    for y in (inner+.045,outer-.045):
        for z in (.56,.98):
            m.tube('돌계단 경사 손스침',(start,y,GRADE+z),(end,y,land+z),.027,'#939693')
            m.tube('중간참 손스침',(end,y,land+z),(end+1.20,y,land+z),.027,'#939693')
        for i in (0,4,8,12,16,20,21):
            x=start+(end-start)*i/count
            z=GRADE+(land-GRADE)*i/count
            m.tube('돌계단 난간 기둥',(x,y,z),(x,y,z+.99),.025,'#92958f')
        m.tube('중간참 끝 기둥',(end+1.2,y,land),(end+1.2,y,land+.99),.025,'#92958f')
    # Upright guard rails are visible around the projecting landing in the same photo.
    m.box('계단과 이어지는 외부 참',end-.06,end+2.66,-.1,inner+.04,land-.26,land,'#c3bfb0')
    for z in (.36,.94):
        m.tube('외부 참 난간',(end,-.05,land+z),(end,inner,land+z),.024,'#979b94')
    for y in (.08,.8,1.6,2.4,3.4):
        m.tube('외부 참 세로살',(end,y,land),(end,y,land+.94),.021,'#979b94')


def upper_balcony(m):
    # The forward edge in the oblique shot runs across the mural, not parallel to
    # it. Back-projecting the band's shared east corner puts the lip at s=22.3
    # and its visible front at approximately n=5m. Hidden rear depth is omitted.
    z=7.46
    inner,outer=-.10,5.03
    start,end=22.3,25.1
    m.box('2층 돌출 발코니 바닥',start,end,inner,outer,z-.27,z,'#c4bfad')
    m.box('2층 발코니 앞턱',start-.035,start+.13,inner,outer,z-.32,z+.05,'#d4cdbd')
    for x,y in ((start+.27,2.45),(end-.19,outer-.34)):
        m.box('중간참과 발코니 사이 기둥',x-.13,x+.13,y-.15,y+.15,3.43,z-.26,'#bdb7a8')
    for h in (.46,.97):
        m.tube('2층 발코니 돌아가는 난간',(start+.1,inner,z+h),(start+.1,outer-.07,z+h),.029,'#aaa9a0')
        m.tube('2층 발코니 돌아가는 난간',(start+.1,outer-.07,z+h),(end,outer-.07,z+h),.029,'#aaa9a0')
    for i in range(20):
        y=inner+.06+i*(outer-inner-.14)/19
        m.tube('2층 발코니 보이는 난간살',(start+.1,y,z+.04),(start+.1,y,z+.97),.018,'#a4a59d')
    for i in range(11):
        x=start+.16+i*(end-start-.24)/10
        m.tube('2층 발코니 보이는 난간살',(x,outer-.07,z+.04),(x,outer-.07,z+.97),.018,'#a4a59d')

def apply(roots):
    root=roots['H8']
    if root.get('서문 현장 대조'): return
    remove={'서문 하부 노출벽','서문 1층 그늘','실물 표기 · 동양미래대학교'}
    matched=[ob for ob in root.children_recursive if ob.get('부위') in remove]
    if len(matched)!=len(remove): raise ValueError('8호관 서문 원형이 예상과 다릅니다: '+str([o.name for o in matched]))
    collection=matched[0].users_collection[0]
    for ob in matched: bpy.data.objects.remove(ob,do_unlink=True)
    mesh=FrontMesh(root,collection)
    deck=float(root.get('base_z',12.16))
    arcade(mesh,deck)
    glazing(mesh,deck-GRADE)
    stairs(mesh)
    upper_balcony(mesh)
    mesh.save()
    root['서문 현장 대조']=STREET+' | '+EARLY+' | '+SCHOOL+' | '+ORTHO
    root['서문 확인 범위']='서문 외부 상인방·학교 상징·점포 간판·그늘진 유리·돌출 창틀·외부 계단과 계단참은 현장 사진에 보인다. 계단 길이·폭·높이는 사진 비례, 원거리 간판 뒤 일부와 가려진 뒤쪽 동선은 미확인.'
