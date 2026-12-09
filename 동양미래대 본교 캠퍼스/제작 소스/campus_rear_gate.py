"""Jangteogol rear gate between H5 and H6 in the registered campus frame."""
from math import cos, pi, sin
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

from campus_dem import ground_z
from patrol_path_assets.gate_seam import cut_line, inside
from street_gate_approaches import outline, part, solid, surface

FRONT = 'https://map.kakao.com/?panoid=1213081021&pan=230&tilt=-5&zoom=2'
OBLIQUE = 'https://map.kakao.com/?panoid=1198694128&pan=202.1&tilt=5&zoom=0'
SCHOOL = 'https://www.dongyang.ac.kr/bbs/dmu/677/248558/artclView.do'
PREFIX = '후문 · '
WEST = Vector((-65.14, 119.64))
EAST = Vector((-57.00, 117.71))
AXIS = (EAST-WEST).normalized()
OUT = Vector((-AXIS.y, AXIS.x))
MIDDLE = (Vector((-58.93,118.14))-WEST).dot(AXIS)
END = (EAST-WEST).length
ASSETS = Path(__file__).with_name('rear_gate_assets')


def xy(u, d):
    return tuple(WEST+AXIS*u+OUT*d)


def level(x, y):
    return ground_z(x, y)+.023


def world(u, d, z):
    return Vector((*xy(u,d),z))


def mark(obj):
    obj['access_route']='rear'
    obj['근거']=FRONT+' | '+OBLIQUE+' | '+SCHOOL
    obj['미확인']='기둥 위치는 서울시 2025년 항공사진 대조. 실측 너비, 높이와 상시 개방 여부는 미확인.'
    return obj


def box(root, name, a, b, near, far, base, height, color, role='walk_fixture'):
    ring=[xy(a,near),xy(b,near),xy(b,far),xy(a,far)]
    return mark(solid(root,PREFIX+name,ring,base,height,color,FRONT,role))


def photo_panel(root, name, a, b, d, low, high, asset, tiles=1):
    verts=[world(a,d,low),world(b,d,low),world(b,d,high),world(a,d,high)]
    ob=mark(part(root,PREFIX+name,verts,[(3,2,1,0)],'b2aba2',FRONT))
    mat=bpy.data.materials.get(PREFIX+asset)
    if mat is None:
        mat=bpy.data.materials.new(PREFIX+asset)
        mat.use_nodes=True
        image=bpy.data.images.load(str(ASSETS/(asset+'.jpg')),check_existing=True)
        image.pack()
        image.filepath='//rear_gate_assets/'+asset+'.jpg'
        tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image=image
        shader=mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value=.83
        mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    ob.data.materials[0]=mat
    uv=ob.data.uv_layers.new(name='현장 표면')
    # West is at the viewer's right when looking from the street.
    coords=[(tiles,0),(0,0),(0,1),(tiles,1)]
    for loop in ob.data.loops:
        uv.data[loop.index].uv=coords[loop.vertex_index]
    return ob


class Tubes:
    def __init__(self):
        self.verts=[]
        self.faces=[]

    def rod(self,a,b,r):
        a,b=Vector(a),Vector(b)
        axis=(b-a).normalized()
        across=axis.cross(Vector((0,1,0)))
        if across.length<.01:
            across=axis.cross(Vector((1,0,0)))
        across.normalize()
        other=axis.cross(across)
        start=len(self.verts)
        sides=8
        for end in (a,b):
            for j in range(sides):
                t=2*pi*j/sides
                self.verts.append(end+r*(across*cos(t)+other*sin(t)))
        for j in range(sides):
            k=(j+1)%sides
            self.faces.append((start+j,start+k,start+sides+k,start+sides+j))
        self.faces.extend((tuple(start+j for j in reversed(range(sides))),
                           tuple(start+sides+j for j in range(sides))))

    def path(self,points,r):
        for a,b in zip(points,points[1:]):
            self.rod(a,b,r)

    def finish(self,root,name,color,role):
        return mark(part(root,PREFIX+name,self.verts,self.faces,color,FRONT,role))


def leaf(root, a, b, name, moving=False):
    metal=Tubes()
    z=max(level(*xy(a,0)),level(*xy(b,0)))+.048
    width=b-a
    h=1.64
    point=lambda u,v: world(u,-.026,z+v)
    metal.path([point(a,0),point(a,h),point(b,h),point(b,0),point(a,0)],.024)
    for v in (.20,.60,1.06,1.45):
        metal.rod(point(a,v),point(b,v),.013)
    # Alternating upright U-loops and circular inserts on the two photographed faces.
    count=max(2,round(width/.36))
    for j in range(count):
        center=a+(j+.5)*width/count
        r=width/count*.31
        if j%2:
            for y0 in (.15,h-.13):
                path=[point(center+r*cos(2*pi*k/18),y0+r*sin(2*pi*k/18)) for k in range(19)]
                metal.path(path,.012)
        else:
            lower,upper=.16,h-.14
            path=[point(center-r,lower),point(center-r,upper)]
            path.extend(point(center+r*cos(pi-pi*k/10),upper+r*sin(pi*k/10)) for k in range(1,11))
            path.append(point(center+r,lower))
            path.extend(point(center+r*cos(pi*k/10),lower-r*sin(pi*k/10)) for k in range(1,11))
            metal.path(path,.013)
    ob=metal.finish(root,name,'a9aeaa','rear_gate_leaf' if moving else 'walk_fixture')
    if moving:
        hinge=world(b,-.026,z)
        for vertex in ob.data.vertices:
            vertex.co-=hinge
        ob.location=hinge
        ob['rear_pedestrian_leaf']=True
        ob['rear_open_degrees']=90.
        ob['산책 조작']='사진에 닫힌 보행문을 모형에서 열 수 있습니다. 실측 회전각과 개방 시간은 미확인.'


def mirror(root, u, angle):
    p=world(u,.53,level(*xy(u,.53)))
    tube=Tubes()
    tube.rod(p,p+Vector((0,0,1.72)),.036)
    tube.finish(root,'주황색 반사경 지주','bd582e','walk_post')
    center=p+Vector((0,0,1.84))
    normal=Vector((OUT.x*cos(angle)+AXIS.x*sin(angle),OUT.y*cos(angle)+AXIS.y*sin(angle),.11)).normalized()
    tangent=normal.cross(Vector((0,0,1))).normalized()
    vertical=tangent.cross(normal).normalized()
    verts=[center+tangent*.275*cos(2*pi*j/24)+vertical*.275*sin(2*pi*j/24) for j in range(24)]
    tube=Tubes()
    tube.path(verts+[verts[0]],.018)
    tube.finish(root,'원형 반사경 테두리','b6a18d','facade_detail')
    front=mark(part(root,PREFIX+'볼록 반사경',verts+[center+normal*.042],
                    [(24,(j+1)%24,j) for j in range(24)],'b7b4a8',FRONT))
    shader=front.data.materials[0].copy()
    shader.use_nodes=True
    shader.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.86
    shader.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.19
    front.data.materials[0]=shader


def trim_ground(root, rings):
    for ob in list(root.children_recursive):
        if ob.type!='MESH' or not ob.get('부위','').startswith(('지면 ·','모형 절단면')):
            continue
        matrix=ob.matrix_world.copy()
        corners=[matrix@Vector(p) for p in ob.bound_box]
        x0,x1=min(p.x for p in corners),max(p.x for p in corners)
        y0,y1=min(p.y for p in corners),max(p.y for p in corners)
        subset=[r for r in rings if min(x for x,y in r)<=x1 and max(x for x,y in r)>=x0
                and min(y for x,y in r)<=y1 and max(y for x,y in r)>=y0]
        if not subset:
            continue
        bm=bmesh.new()
        bm.from_mesh(ob.data)
        bm.transform(matrix)
        for ring in subset:
            for a,b in zip(ring,ring[1:]+ring[:1]):
                cut_line(bm,a,b)
        remove=[f for f in bm.faces if any(inside(f.calc_center_median().x,
                f.calc_center_median().y,ring) for ring in subset)]
        if remove:
            bmesh.ops.delete(bm,geom=remove,context='FACES')
            bm.transform(matrix.inverted())
            bm.normal_update()
            bm.to_mesh(ob.data)
            ob.data.update()
        bm.free()


def apply(roots):
    land=roots['LAND']
    if land.get('장터골 후문 보행면'):
        return
    street=[(xy(u,1.40),xy(u,5.75)) for u in (-4,0,END,END+4)]
    apron=[(xy(-.42,d),xy(END+.42,d)) for d in (-1.4,0,1.4)]
    # The inside access aisle already exists between the two hall footprints.
    trim_ground(land,[outline(street),outline(apron)])
    mark(surface(land,PREFIX+'장터골 쪽 짧은 아스팔트 골목',street,level,'lane',FRONT))
    mark(surface(land,PREFIX+'문 앞 회색 진입면',apron,level,'unresolved_paving',FRONT))
    for i,u in enumerate((0,MIDDLE,END)):
        base=level(*xy(u,0))-.04
        size=(.36,.33,.34)[i]
        box(land,'석재 문기둥',u-size,u+size,-.33,.33,base,2.20,'a79e90')
        photo_panel(land,'문기둥 전면 돌결',u-size+.045,u+size-.045,.331,base+.06,base+2.15,'pier-face')
        box(land,'기둥 덮개',u-size-.033,u+size+.033,-.361,.361,base+2.20,.09,'b7afa2')
        if i==1:
            photo_panel(land,'가운데 기둥의 청색 교명판',u-.235,u+.235,.337,base+.66,base+1.57,'plaque')
    left,right=.38,MIDDLE-.35
    for j in range(4):
        a=left+(right-left)*j/4+.009
        b=left+(right-left)*(j+1)/4-.009
        leaf(land,a,b,'차량문 닫힌 격자 '+str(j+1))
    leaf(land,MIDDLE+.35,END-.36,'좁은 보행문',moving=True)
    for a,b,finish,h,color in [(-3.8,-.36,'gray-brick',1.60,'625f59'),(END+.34,END+4.2,'brick',1.40,'8a624d')]:
        base=level(*xy((a+b)*.5,0))-.14
        box(land,'도로 쪽 낮은 벽돌담',a,b,-.10,.16,base,h,color)
        photo_panel(land,'담장 바깥 벽돌 표면',a,b,.162,base+.03,base+h-.03,finish,(b-a)/1.65)
    mirror(land,.05,-.47)
    mirror(land,MIDDLE-.51,1.08)
    land['장터골 후문 보행면']=True
    bpy.context.view_layer.update()
