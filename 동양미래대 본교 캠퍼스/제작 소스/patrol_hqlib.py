"""Library corner, courtyard rail and planted edges visible in the 2021/2025 photos."""
from math import cos, sin, pi
from pathlib import Path
import json
import random

import bpy
from mathutils import Vector

import fixture_surfaces
import tree_shrubs
import patrol_hqlib_gate
import patrol_street_crowns


PHOTO = 'https://m.blog.naver.com/money1950/224062473501'
TOUR = 'https://www.youtube.com/watch?v=Mqz-5McRxAs&t=124s'
GRADE = 12.92
PREFIX = '도서관 광장 모서리 · '


def surface(label, color, roughness, metallic):
    mat = bpy.data.materials.get(PREFIX+label)
    if mat:
        return mat
    mat = bpy.data.materials.new(PREFIX+label)
    mat.use_nodes = True
    linear = tuple(((v/255+.055)/1.055)**2.4 for v in color)+(1,)
    mat.diffuse_color = linear
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = linear
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metallic
    return mat


class Piece:
    def __init__(self, root, name):
        self.root, self.name = root, name if name.startswith('1호관 ') else PREFIX+name
        self.points, self.polys, self.ids, self.uvs, self.mats = [], [], [], [], []

    def face(self, points, mat, uv=None):
        refs = list(map(Vector, points))
        if mat not in self.mats:
            self.mats.append(mat)
        if uv is None:
            n = (refs[1]-refs[0]).cross(refs[2]-refs[0])
            a = max(range(3), key=lambda k: abs(n[k]))
            uv = [((p.y if a==0 else p.x)*2., (p.y if a==2 else p.z)*2.) for p in refs]
        self.uvs.extend(uv)
        start = len(self.points)
        self.points.extend(refs)
        self.polys.append(tuple(range(start,start+len(refs))))
        self.ids.append(self.mats.index(mat))

    def prism(self, x0,x1,y0,y1,z0,z1,side,top=None):
        a=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
        self.face([(*p,z1) for p in a],top or side)
        for i in range(4):
            p,q=a[i],a[(i+1)%4]
            self.face([(*p,z0),(*q,z0),(*q,z1),(*p,z1)],side)

    def tube(self, a,b,r,mat,n=12):
        a,b=Vector(a),Vector(b)
        d=(b-a).normalized()
        e=d.cross(Vector((0,0,1)) if abs(d.z)<.9 else Vector((1,0,0))).normalized()
        f=d.cross(e).normalized()
        ring=[r*(e*cos(i*2*pi/n)+f*sin(i*2*pi/n)) for i in range(n)]
        self.face([a+s for s in reversed(ring)],mat)
        self.face([b+s for s in ring],mat)
        for i,s in enumerate(ring):
            t=ring[(i+1)%n]
            self.face([a+s,a+t,b+t,b+s],mat)

    def finish(self, note, role='exterior_detail'):
        inv=self.root.matrix_world.inverted_safe()
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata([tuple(inv@v) for v in self.points],[],self.polys)
        for mat in self.mats:
            mesh.materials.append(mat)
        mesh.polygons.foreach_set('material_index',self.ids)
        uv=mesh.uv_layers.new(name='사진에 맞춘 표면')
        uv.data.foreach_set('uv',[n for point in self.uvs for n in point])
        mesh.update()
        ob=bpy.data.objects.new(self.name,mesh)
        self.root.users_collection[0].objects.link(ob)
        ob.parent=self.root
        ob['component_role']=role
        ob['사진 근거']=PHOTO+' · '+TOUR
        ob['확인 범위']=note
        return ob


def corner_columns(root):
    graphite=surface('접힌 흑연색 금속',(60,62,65),.34,.58)
    ridge=surface('모서리 금속 턱',(77,78,83),.31,.6)
    for east,x,z0 in [(True,36.,GRADE+.06),(False,0.,16.45)]:
        p=Piece(root,('동북' if east else '서북')+' 모서리 겹금속')
        s=1 if east else -1
        # The light catches two rolled edges on the wrap, with a groove between them.
        profile=[(-.28,.081),(-.244,.111),(-.19,.151),(-.112,.163),(-.08,.135),
                 (-.026,.128),(.026,.16),(.094,.145),(.147,.088),(.159,.018),
                 (.141,-.067),(.12,-.106),(.122,-.173),(.093,-.235),(.08,-.27)]
        xy=[(x+s*dx,27+dy) for dx,dy in profile]
        if east:
            xy.reverse()
        for i,(a,b) in enumerate(zip(xy,xy[1:])):
            p.face([(*a,z0),(*b,z0),(*b,26.53),(*a,26.53)],ridge if i in (2,7,10) else graphite)
        p.finish('사진에 보이는 북측 양 끝 입면의 돌출 테두리. 서북 모서리는 지상 식재에 가려진 하부를 제외.')


def library_glass(root):
    # Individual clear upper lights at the library NE corner. Each crop is used once
    # on the corresponding photographed bay. Existing metal mullions stay in front.
    mat=surface('북동 창 자체의 빛과 맞은편 반사',(118,149,159),.25,.15)
    bsdf=mat.node_tree.nodes.get('Principled BSDF')
    if not bsdf.inputs['Base Color'].is_linked:
        path=Path(__file__).with_name('patrol_hqlib_assets')/'library-corner-lites.png'
        pic=bpy.data.images.load(str(path),check_existing=True)
        if not pic.packed_file:
            pic.pack()
        pic.filepath='//patrol_hqlib_assets/'+path.name
        sampler=mat.node_tree.nodes.new('ShaderNodeTexImage')
        sampler.image=pic
        mat.node_tree.links.new(sampler.outputs['Color'],bsdf.inputs['Base Color'])
        mat.node_tree.links.new(sampler.outputs['Color'],bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value=.17
    p=Piece(root,'북동측 상단 두 줄의 촬영된 창')
    for row,level in enumerate((5,4)):
        base=.55+level*4.32
        low=base+2.70*.22+.029
        high=base+2.70-.034
        step=(35.76-.25)/20
        for i in range(3):
            right=35.76-i*step-.035
            left=right-step+.07
            c=i+3*row
            u0,u1=(c+.007)/6,(c+.993)/6
            p.face([(right,27.119,low),(left,27.119,low),(left,27.119,high),(right,27.119,high)],
                   mat,[(u0,.01),(u1,.01),(u1,.99),(u0,.99)])
    p.finish('2025년 사진에서 식재와 깃발에 가리지 않은 위쪽 두 개 창띠의 모서리 세 칸씩. 창마다 다른 반사와 밝기를 해당 칸에만 사용.')


def hall_one(root):
    official='https://www.dongyang.ac.kr/sites/dmu/images/sub/campus1-2.jpg'
    frame=surface('1호관 열린 창의 짙은 가장자리',(58,64,61),.36,.48)
    light=surface('1호관 열린 창의 청록 반사',(86,139,141),.19,.24)
    dark=surface('1호관 그늘에서 열린 창',(63,83,82),.23,.22)
    p=Piece(root,'1호관 광장면 서향 단창 두 개의 열린 아래짝')
    # The closed lower lite is obscured by its tilted sash except for the shadow gap.
    for idx,glass in [(1,dark),(3,light)]:
        z=15.49+idx*3.70-1.22
        pts=[(59.760,27.895,z+.092),(59.760,29.335,z+.092),
             (59.984,29.335,z+.536),(59.984,27.895,z+.536)]
        p.face(list(reversed(pts)),glass)
        for a,b in zip(pts,pts[1:]+pts[:1]):
            p.tube(a,b,.027,frame,8)
    obs=p.finish('1호관 광장 사진에서 차양 위의 서향 단창 중 아래서 둘째와 넷째 창이 기울어 열린 부분만 재현. 그 사이 창은 나뭇잎에 가려져 미확인.')
    obs['사진 근거']=official
    p=Piece(root,'1호관 북향 기단의 붉은 노출 부속')
    src = Path(__file__).with_name('viewer')/'hq_plinth_photo29.json'
    spec = json.loads(src.read_text(encoding='utf-8'))
    assert abs(GRADE-spec['datum']) < .0001
    red = surface('1호관 기단의 짙은 붉은 도장',(155,46,45),.58,.12)
    metal = surface('1호관 기단 노출 부속의 원형 금속',(94,98,96),.47,.58)
    light = surface('1호관 기단 노출 부속의 밝은 원형 면',(211,211,198),.43,.44)
    dx,dy=spec['direction']
    for x,y in spec['anchors']:
        def point(s,h):
            return (x+dx*s,y+dy*s,GRADE+h)
        stations=[(0,.01),*spec['bend']]
        for a,b in zip(stations,stations[1:]):
            p.tube(point(*a),point(*b),spec['uprightRadius'],red,14)
        end=spec['bend'][-1][0]
        h,r,l=spec['height'],spec['endRadius'],spec['endLength']
        p.tube(point(end-.003,h),point(end+l,h),r,metal,16)
        f=end+l+spec['frontGap']
        p.tube(point(end+l-.002,h),point(f+.006,h),spec['faceRadius'],light,16)
    obs=p.finish('현장 사진 29에서 세 개의 붉은 곡관과 둥근 금속 앞면이 보인다. 기존 기단 고정점을 유지했고 굽힘·깊이·정확한 간격은 추정. 벽 뒤 구조는 변경하지 않음.')
    obs['사진 근거']='캠퍼스 현장 사진 29'


def hedge(root,label,x0,x1,y0,y1):
    plant=tree_shrubs.greenery_material('도서관 광장 생울타리 · 잎과 잔가지','hedge_broadleaf.jpg')
    p=Piece(root,label+' · 깎은 생울타리')
    rng=random.Random(round(x0*100))
    counts=max(2,round((x1-x0)/.38))
    rings=[]
    for i in range(counts+1):
        x=x0+(x1-x0)*i/counts
        jitter=rng.uniform(-.045,.045)
        h=GRADE+.83+rng.uniform(-.058,.058)
        rings.append([(x,y0+jitter,GRADE+.21),(x,y0-.015+jitter,h-.09),
                      (x,y0+.16+jitter,h),(x,y1-.14+jitter,h+.03),
                      (x,y1+jitter,h-.095),(x,y1+jitter,GRADE+.21)])
    for a,b in zip(rings,rings[1:]):
        for j in range(5):
            p.face([a[j],b[j],b[j+1],a[j+1]],plant)
    p.face(list(reversed(rings[0])),plant)
    p.face(rings[-1],plant)
    p.finish('북쪽 포장 경계에서 지상 사진으로 확인한 낮게 다듬은 식재 줄. 각 나무의 밑동은 미확인.')


def garden(root):
    stone=fixture_surfaces.material('honed_granite')
    rose=surface('얇은 분홍 경계석',(145,115,106),.76,.03)
    cap=surface('경계석 윗돌',(164,137,125),.72,.03)
    earth=surface('화단 속 흙',(67,61,50),.93,0.)
    silver=surface('난간의 무광 스테인리스',(183,190,188),.31,.64)
    for label,x0,x1 in [('서편 화단',22.25,35.33),('동편 화단',41.06,47.26)]:
        p=Piece(root,label+' · 화단 경계')
        p.prism(x0,x1,27.94,33.62,GRADE+.018,GRADE+.075,stone,earth)
        p.prism(x0,x1,33.44,33.65,GRADE+.02,GRADE+.27,rose,cap)
        for x in (x0,x1-.17):
            p.prism(x,x+.17,28.04,33.44,GRADE+.01,GRADE+.27,rose,cap)
        p.finish('서울시 2025년 25cm 항공사진의 두 녹지 블록과 사진에 노출된 경계. 화단 안쪽 개별 식재 위치는 미확인.','walk_planting')
        hedge(root,label,x0+.18,x1-.18,32.49,33.43)
    p=Piece(root,'짧은 석재 턱과 스테인리스 가로 난간')
    p.prism(35.44,39.71,33.42,33.63,GRADE+.015,GRADE+.24,stone,cap)
    for x in (35.55,36.59,37.63,38.67,39.63):
        p.tube((x,33.53,GRADE+.238),(x,33.53,GRADE+1.03),.025,silver)
    for i,h in enumerate((.39,.58,.77,1.03)):
        p.tube((35.48,33.53,GRADE+h),(39.68,33.53,GRADE+h),.019 if i<3 else .032,silver)
    p.finish('지상 사진 두 촬영 시점에서 일치하는 손스침과 세 가로봉. 화단 두 끝 사이 위치는 정사사진에 맞춤. 동쪽 약 1.4m는 열림.','walk_fence_line')
    # A short descending part is visible before it disappears below the paving.
    # Only that exposed portion is represented. No unseen stairs are inferred.
    p=Piece(root,'입구 안으로 내려가는 손스침의 보이는 구간')
    for i,h in enumerate((.58,.77,1.03)):
        p.tube((39.63,33.51,GRADE+h),(39.63,32.43,GRADE+h-.44),.019 if i<2 else .032,silver)
    p.finish('사진에서 바닥 위로 보이는 반환 부분. 안쪽 계단 유무, 단수, 깊이와 난간이 끝나는 위치는 미확인.','walk_fence_line')
    p=Piece(root,'생울타리 앞 경사진 작은 표찰')
    m=surface('짙은 표찰 면',(49,54,59),.5,.35)
    p.face([(43.24,33.30,GRADE+.46),(43.74,33.30,GRADE+.46),
            (43.74,33.44,GRADE+.29),(43.24,33.44,GRADE+.29)],m)
    p.finish('2025년 사진에 있는 작은 판의 방향과 윤곽. 표면 글씨는 미확인.')


def apply(roots):
    if not roots['LIB'].get('북동 광장 사진 보완 v5'):
        corner_columns(roots['LIB'])
        library_glass(roots['LIB'])
        garden(roots['SITE'])
        roots['LIB']['북동 광장 사진 보완 v5']=True
    if not roots['HQ'].get('광장 모서리 단창 보완 v5'):
        hall_one(roots['HQ'])
        roots['HQ']['광장 모서리 단창 보완 v5']=True
    patrol_hqlib_gate.apply(roots)
    patrol_street_crowns.apply(roots)
