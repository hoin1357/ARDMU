"""Visible 5호관 studio face, registered on its south-east footprint edge.

The photo is from the university's 65.7 s tour frame. The glazing and lettering
are cropped only from this face. The photographic door does not reveal its room.
"""
from collections import defaultdict
from pathlib import Path
from math import hypot

import bpy
from mathutils import Vector

HERE = Path(__file__).with_name("shot_envelope_assets")
SOURCE = "https://www.youtube.com/watch?v=GoPUya3PD9M&t=65"
PREFIX = "후퇴한 남동측 스튜디오 · "
QUAD_UV = ((0,0),(1,0),(1,1),(0,1))


def _material(label, rgb, roughness, metal=0, photo=None, glazing=False):
    name = "5호관 스튜디오 · " + label
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    linear = tuple((v/255/12.92 if v/255 <= .04045 else ((v/255+.055)/1.055)**2.4) for v in rgb)+(1,)
    bs = mat.node_tree.nodes.get("Principled BSDF")
    mat.diffuse_color = linear
    bs.inputs["Base Color"].default_value = linear
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = roughness
    if glazing:
        bs.inputs["Coat Weight"].default_value = .22
        bs.inputs["Coat Roughness"].default_value = .18
        mat["campus_glass"] = True
    if photo:
        tex = mat.node_tree.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(str(HERE/photo),check_existing=True)
        tex.image.pack()
        tex.extension = 'EXTEND'
        mat.node_tree.links.new(tex.outputs["Color"], bs.inputs["Base Color"])
    mat["사진"] = SOURCE
    return mat


class Studio:
    def __init__(self,root,collection):
        self.root=root
        self.collection=collection
        self.surfaces=defaultdict(list)
        # End points are the studio's surveyed footprint edge in the project grid.
        x0,y0=-34.23,98.76
        x1,y1=-19.29,95.80
        self.x,self.y=x0,y0
        self.vx,self.vy = x1-x0,y1-y0
        self.length=hypot(self.vx,self.vy)
        self.nx,self.ny=self.vy/self.length,-self.vx/self.length
        self.z=float(root.get("base_z",12.68))

    def point(self,u,z,offset):
        return Vector((self.x+self.vx*u+self.nx*offset,
                       self.y+self.vy*u+self.ny*offset,self.z+z))

    def front(self,label,material,left,right,low,high,depth,uv=QUAD_UV):
        self.surfaces[(label,material)].append(([
            self.point(left,low,depth),self.point(right,low,depth),
            self.point(right,high,depth),self.point(left,high,depth)],uv))

    def box(self,label,material,left,right,low,high,back,front):
        pts=[self.point(u,z,d) for d in (front,back)
             for u,z in ((left,low),(right,low),(right,high),(left,high))]
        for inds in ((0,1,2,3),(7,6,5,4),(4,5,1,0),(3,2,6,7),(0,3,7,4),(1,5,6,2)):
            self.surfaces[(label,material)].append(([pts[i] for i in inds],QUAD_UV))

    def finish(self):
        for (label,material),faces in self.surfaces.items():
            name="5호관 스튜디오 · "+label
            verts=[p for face,_ in faces for p in face]
            center=sum(verts,Vector((0,0,0)))/len(verts)
            mesh=bpy.data.meshes.new(name)
            mesh.from_pydata([v-center for v in verts],[],[tuple(range(i,i+4)) for i in range(0,len(verts),4)])
            mesh.materials.append(material)
            mesh.update()
            uv=mesh.uv_layers.new(name='표면 사진 좌표')
            for poly,(_,coords) in zip(mesh.polygons,faces):
                for index,coord in zip(poly.loop_indices,coords):
                    uv.data[index].uv=coord
            obj=bpy.data.objects.new(name,mesh)
            self.collection.objects.link(obj)
            obj.parent=self.root
            obj.location=self.root.matrix_world.inverted()@center
            obj['부위']=PREFIX+label
            obj['campus_part']='facade_detail'
            obj['component_role']='facade_detail'
            obj['스튜디오 사진 정합']=True


def apply(roots):
    root=roots['H5']
    if any(o.get('스튜디오 사진 정합') for o in root.children_recursive):
        return
    originals=[o for o in root.children_recursive if o.get('부위','').startswith(PREFIX)]
    if not originals:
        raise RuntimeError('5호관 스튜디오 기존 입면을 찾지 못했습니다.')
    collection=originals[0].users_collection[0]
    # Preserve the registered wall body and change only the visible studio assemblies.
    for o in originals:
        if o.get('부위')!=PREFIX+'엷은 외장':
            bpy.data.objects.remove(o,do_unlink=True)
    s=Studio(root,collection)
    rim=_material('검은 금속 프레임',(42,43,48),.38,.34)
    recess=_material('개구부 안쪽 그늘',(63,66,64),.77)
    metal=_material('은빛 차양',(181,176,167),.37,.35)
    sign=_material('영상에서 읽은 금속 전면',(180,178,170),.43,.26,'studio-fascia.jpg')
    brown=_material('갈색 패널',(108,74,49),.53,.07,'studio-brown-enamel.jpg')
    blue=_material('파란 표식',(45,55,115),.53,.05,'studio-blue-plaque.jpg')
    pane=_material('저층 유리 반사',(96,100,104),.38,.06,'studio-glazing.jpg',True)
    green=_material('윗창 연회녹색 유리',(151,169,161),.30,.14,glazing=True)
    lower=_material('윗창 작은 아래쪽 어두운 유리',(96,111,110),.32,.15,glazing=True)
    trim=_material('윗창 은회색 창틀',(149,153,150),.43,.43)
    band=_material('창 윗머리 회색 띠',(116,129,135),.57,.09)
    louver=_material('긴 벽감의 수평 흰살',(192,194,188),.54,.08)
    stone=_material('스튜디오 문턱',(135,135,128),.78)
    z1=float(root.get('eave_z',24.94))-s.z
    # Seven uneven panes, two narrow middle panes, brown panel left of glazed corner.
    left,right=.225,.744
    g0,g1=.13,z1*.232
    s.box('저층 투명부의 검은 바깥틀',rim,left-.007,right+.007,g0-.07,g1+.05,.08,.83)
    s.box('왼쪽 갈색 패널',rim,.104,left,g0,g1,.09,.832)
    s.front('왼쪽 갈색 패널 전면',brown,.105,left-.005,g0+.07,g1-.07,.840)
    s.box('사진의 파란 표식',rim,.131,.201,1.24,1.47,.841,.861)
    s.front('사진의 파란 표식 면',blue,.131,.201,1.24,1.47,.864)
    fractions=(0,.111,.282,.442,.530,.616,.804,1)
    nodes=[left+(right-left)*u for u in fractions]
    for i,(a,b) in enumerate(zip(nodes,nodes[1:])):
        uv=((i/7,0),((i+1)/7,0),((i+1)/7,1),(i/7,1))
        s.front('일곱 유리 패널',pane,a+.0027,b-.0027,g0,g1,.852,uv)
    for a in nodes:
        s.box('세로 검은 금속 문설주',rim,a-.004,a+.004,g0-.02,g1+.013,.84,.905)
    s.box('바닥틀과 위틀',rim,left-.006,right+.006,g0-.025,g0+.058,.83,.914)
    s.box('바닥틀과 위틀',rim,left-.006,right+.006,g1-.090,g1+.025,.83,.914)
    s.box('윗고정창 가로 프레임',rim,left,right,g1-.37,g1-.328,.851,.875)
    # One slender, dark pull is identifiable on the left leaf.
    x=nodes[1]-.005
    s.box('왼쪽 유리문의 손잡이',rim,x-.0021,x+.0021,1.15,1.38,.904,.960)
    s.box('낮은 돌 문턱',stone,.101,right+.011,.013,g0-.023,.06,1.04)
    # Cantilevered silver fascia. The leftmost joints and actual letters are photographed.
    c0,c1=.080,.875
    ch=z1*.283
    s.box('금속 차양',metal,c0,c1,g1+.03,ch,.036,1.24)
    s.front('차양의 사진 속 이음과 글자',sign,c0+.001,c1-.001,g1+.055,ch-.018,1.245)
    s.box('차양 하부의 짙은 선',rim,c0+.002,c1-.002,g1+.022,g1+.049,1.08,1.245)
    for u in (.084,.178,.234):
        s.box('금속 차양의 세로 이음',metal,u-.0009,u+.0009,g1+.061,ch-.026,1.245,1.252)
    # Each upper window has a thin head light, one tall field and two small lower panes.
    for lo,hi in ((.386,.586),(.702,.902)):
        low,high=lo*z1,hi*z1
        s.front('상층의 회색 가로 띠',band,.015,.982,high+.005,min(z1,high+.42),.102)
        for center in (.28,.50):
            a,b=center-.060,center+.060
            s.box('윗창의 깊은 외곽과 측면',recess,a-.004,b+.004,low-.04,high+.02,.05,.156)
            s.front('상층의 옅은 유리',green,a,b,low+.061,high-.05,.160)
            c=low+.195*(high-low)
            s.front('하부 두 창의 짙은 유리',lower,a+.003,b-.003,low+.062,c,.165)
            for pos in (a,b):
                s.box('윗창의 은색 테두리',trim,pos-.0018,pos+.0018,low-.016,high,.157,.178)
            s.box('윗창의 은색 테두리',trim,center-.0018,center+.0018,low,c,.158,.185)
            for z in (low+.018,c,low+.771*(high-low),high-.018):
                s.box('윗창의 가로 프레임',trim,a,b,z-.024,z+.024,.159,.19)
    # A single tall reveal with closely spaced horizontal light lines is visible on the right.
    a,b=.748,.898
    low,high=z1*.379,z1*.899
    s.box('세로 벽감',recess,a,b,low,high,.053,.114)
    s.front('세로 벽감의 밝은 바탕',louver,a+.004,b-.004,low+.05,high-.042,.118)
    intervals=29
    for i in range(1,intervals):
        z=low+(high-low)*i/intervals
        s.box('세로 벽감의 수평 날',louver,a+.005,b-.005,z,z+.053,.122,.176)
    s.finish()
    root['스튜디오 원본 영상']=SOURCE
    root['스튜디오 확인 범위']='검은 틀의 일곱 유리칸, 갈색 옆판의 파란 표식, 금속 차양의 이음과 촬영 당시 글자, 옅은 윗창의 아래 두 칸, 오른쪽 긴 수평살 벽감. 실내·유리의 작동방식·가려진 차양 끝 실측은 모름.'
