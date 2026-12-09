"""The photographed west monument wall at the Gyeongin-ro campus entrance."""
from pathlib import Path
from math import cos, sin, pi
import random

import bpy
from mathutils import Vector
from campus_dem import ground_z

PHOTO = 'https://map.kakao.com/?panoid=1213084028&pan=334.5&tilt=32.8&zoom=1'
LABEL = '정문 서쪽 교명 담장'
START = Vector((98.77,18.46))
ALONG = Vector((-1.99,8.07)).normalized()
INWARD = Vector((-ALONG.y,ALONG.x))


def material(name, color, rough=.8, metal=0):
    key=LABEL+' · '+name
    mat=bpy.data.materials.get(key)
    if mat:
        return mat
    mat=bpy.data.materials.new(key)
    mat.use_nodes=True
    values=[int(color[i:i+2],16)/255 for i in (0,2,4)]
    rgba=tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in values)+(1,)
    mat.diffuse_color=rgba
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=rgba
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    return mat


def sign_material():
    mat=material('사진에서 펼친 교표와 교명','4c4b49',.55,.13)
    bs=mat.node_tree.nodes.get('Principled BSDF')
    if not bs.inputs['Base Color'].is_linked:
        asset=Path(__file__).with_name('patrol_hqlib_assets')/'gate-nameplate.png'
        pic=bpy.data.images.load(str(asset),check_existing=True)
        pic.pack()
        pic.filepath='//patrol_hqlib_assets/gate-nameplate.png'
        node=mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.image=pic
        for a,b in [('Color','Base Color'),('Alpha','Alpha')]:
            mat.node_tree.links.new(node.outputs[a],bs.inputs[b])
        mat.surface_render_method='DITHERED'
    return mat


def textured(name,color,file):
    mat=material(name,color)
    bs=mat.node_tree.nodes.get('Principled BSDF')
    if not bs.inputs['Base Color'].is_linked:
        pic=bpy.data.images.load(str(Path(__file__).with_name('patrol_hqlib_assets')/file),check_existing=True)
        pic.pack()
        pic.filepath='//patrol_hqlib_assets/'+file
        node=mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.image=pic
        mat.node_tree.links.new(node.outputs['Color'],bs.inputs['Base Color'])
    return mat


def xy(u,v):
    return START+ALONG*u+INWARD*v


def floor(u,v=0):
    return ground_z(*xy(u,v))


class Piece:
    def __init__(self, root, title):
        self.root=root
        self.title=title
        self.faces=[]
        self.points=[]
        self.materials=[]
        self.indices=[]
        self.uv=[]

    def face(self,pts,mat,uv=None):
        start=len(self.points)
        self.points.extend([Vector((*xy(u,v),z)) for u,v,z in pts])
        self.faces.append(tuple(range(start,start+len(pts))))
        if mat not in self.materials:
            self.materials.append(mat)
        self.indices.append(self.materials.index(mat))
        if uv is None:
            axis=max((0,1),key=lambda i:max(p[i] for p in pts)-min(p[i] for p in pts))
            uv=[(q[axis]/1.15,(q[1-axis] if all(abs(p[2]-pts[0][2])<.0001 for p in pts) else q[2])/.39) for q in pts]
        self.uv.extend(uv)

    def box(self,u0,u1,v0,v1,z0,z1,mat):
        p=[(u,v,z) for z in (z0,z1) for u,v in ((u0,v0),(u1,v0),(u1,v1),(u0,v1))]
        for ids in ((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):
            self.face([p[i] for i in ids],mat)

    def tube(self,u,v,r,bottom,top,mat,n=12):
        ring=[(u+r*cos(i*2*pi/n),v+r*sin(i*2*pi/n)) for i in range(n)]
        self.face([(*p,top) for p in ring],mat)
        for i,pt in enumerate(ring):
            end=ring[(i+1)%n]
            self.face([(*pt,bottom),(*end,bottom),(*end,top),(*pt,top)],mat)

    def plate(self,u,v,z,r,mat,convex=0,turn=0,n=48):
        # Gently curved disks facing the street in the observed direction.
        def vertex(radius,angle,offset):
            s=radius*cos(angle)
            return (u+s*cos(turn)+offset*sin(turn),v+s*sin(turn)-offset*cos(turn),z+radius*sin(angle))
        rings=[[(vertex(r*f,2*pi*i/n,convex*(1-f*f))) for i in range(n)] for f in (.25,.5,.75,1)]
        self.face(rings[0],mat)
        for a,b in zip(rings,rings[1:]):
            for i in range(n):
                j=(i+1)%n
                self.face([a[i],b[i],b[j],a[j]],mat)

    def save(self):
        inv=self.root.matrix_world.inverted()
        mesh=bpy.data.meshes.new(self.title)
        mesh.from_pydata([inv @ p for p in self.points],[],self.faces)
        for mat in self.materials:
            mesh.materials.append(mat)
        uv=mesh.uv_layers.new(name='교명 실사진')
        for p,m in zip(mesh.polygons,self.indices):
            p.material_index=m
        for data,coord in zip(uv.data,self.uv):
            data.uv=coord
        mesh.update()
        obj=bpy.data.objects.new(self.title,mesh)
        self.root.users_collection[0].objects.link(obj)
        obj.parent=self.root
        obj['부위']=self.title
        obj['근거']=PHOTO
        obj['component_role']='exterior_photo_detail'
        obj['사진 날짜']='2026-08-04'
        obj['위치·치수']='로드뷰와 정사사진의 정문 포장 모서리 네 곳으로 위치 정합. 높이·두께는 사진 비례이며 실측 미확인.'
        return obj


def apply(roots):
    root=roots['HQ']
    if bpy.data.objects.get(LABEL+' · 교명과 석재'):
        return
    stone=textured('회분홍 화강석','ad9691','gate-granite-pink.jpg')
    light=material('밝은 화강석 덮개','bba8a0')
    joint=material('석재 줄눈','776963')
    edging=material('회색 경계석','a9aaaa')
    gravel=material('식재 흙','514a3c')
    frame=material('회색 등틀','9eaaa8',.4,.40)
    dark=material('등틀 안쪽','5c6766',.54,.25)
    glass=material('옅은 청록 등유리','92abaa',.28,.2)
    metal=material('회색 거울 테','b7b9b1',.32,.62)
    mirror=material('볼록 거울','c9cece',.13,.90)
    support=material('주황 도장 지주','b5763a',.57,.25)
    p=Piece(root,LABEL+' · 교명과 석재')
    length=8.35
    cap=5.78
    p.box(0,length,.012,.39,floor(0)-.16,cap,joint)
    colors=[stone,textured('따뜻한 석판','b09a92','gate-granite-warm.jpg'),textured('회분홍 석판','a6938e','gate-granite-grey.jpg')]
    rng=random.Random(541)
    for j in range(7):
        high=cap-j*.49
        low=high-.479
        start=0
        while start<length:
            end=min(length,start+(.72 if j%2 and start==0 else 1.41))
            p.box(start+.003,end-.003,-.012,.022,low,high,colors[rng.randrange(len(colors))])
            start=end
    p.box(-.03,length+.03,-.045,.421,cap+.003,cap+.09,light)
    # The photographed sign contains the complete blue symbol and Hangul lettering.
    p.face([(1.50,-.019,4.61),(5.65,-.019,4.61),(5.65,-.019,5.37),(1.50,-.019,5.37)],
           sign_material(),[(0,0),(1,0),(1,1),(0,1)])
    p.save()
    p=Piece(root,LABEL+' · 석주와 사각 유리등')
    u=8.94
    half=.49
    base=floor(u,.15)
    shaft=7.04
    p.box(u-half,u+half,-.15,.83,base-.24,shaft,stone)
    for h in (base+.53,base+1.07,base+1.60,base+2.13):
        if h<shaft-.12:
            p.box(u-half,u+half,-.153,-.15,h,h+.012,joint)
    p.box(u-.53,u+.53,-.19,.87,shaft,shaft+.07,light)
    p.box(u-.42,u+.42,-.095,.755,shaft+.07,shaft+1.09,glass)
    for du in (-.45,.45):
        for v in (-.13,.79):
            p.box(u+du-.02,u+du+.02,v-.02,v+.02,shaft+.065,shaft+1.10,frame)
    for dz in (.075,.39,.72,1.08):
        p.box(u-.475,u+.475,-.15,.81,shaft+dz,shaft+dz+.035,frame)
    p.box(u-.54,u+.54,-.20,.86,shaft+1.105,shaft+1.18,dark)
    p.box(u-.56,u+.56,-.22,.88,shaft+1.17,shaft+1.225,light)
    p.plate(u,-.16,shaft-.55,.14,frame)
    p.plate(u,-.166,shaft-.55,.117,material('원형 흰 표찰','d7dcda'))
    p.save()
    p=Piece(root,LABEL+' · 원형 볼록거울')
    mirror_xy=Vector((98.90,17.98))-START
    u,v=mirror_xy.dot(ALONG),mirror_xy.dot(INWARD)
    z=floor(u,v)
    p.tube(u,v,.035,z-.12,z+1.65,support)
    p.plate(u,v-.01,z+1.93,.343,support,.010,-.18)
    p.plate(u,v-.024,z+1.94,.337,metal,.020,-.18)
    p.plate(u,v-.034,z+1.94,.318,mirror,.047,-.18)
    p.save()
    # The low planted strip reaches the pier and follows the slope of the lane.
    p=Piece(root,LABEL+' · 담장 앞 회색 턱과 관목')
    leaves=textured('사진에서 확인한 낮은 관목','52602c','gate-hedge.jpg')
    for j in range(24):
        a=.10+(length-.10)*j/24
        b=.10+(length-.10)*(j+1)/24
        za=floor(a,-.38)
        zb=floor(b,-.38)
        p.face([(a,-.60,za+.005),(b,-.60,zb+.005),(b,-.60,zb+.12),(a,-.60,za+.12)],edging)
        p.face([(a,-.60,za+.12),(b,-.60,zb+.12),(b,-.51,zb+.125),(a,-.51,za+.125)],edging)
        p.face([(a,-.51,za+.12),(b,-.51,zb+.12),(b,-.015,zb+.12),(a,-.015,za+.12)],gravel)
        if j<1 or j>22:
            continue
        for v in (-.20,-.36):
            c=(a+b)*.5+rng.uniform(-.10,.10)
            rad=rng.uniform(.18,.24)
            h=za+rng.uniform(.30,.43)
            lower=[(c+rad*.83*cos(i*pi/4),v+rad*.66*sin(i*pi/4),za+.142) for i in range(8)]
            mid=[(c+rad*cos(i*pi/4),v+rad*.76*sin(i*pi/4),h-.09+rng.uniform(-.025,.025)) for i in range(8)]
            upper=[(c+rad*.72*cos(i*pi/4),v+rad*.58*sin(i*pi/4),h+rng.uniform(-.014,.022)) for i in range(8)]
            for k in range(8):
                nxt=(k+1)%8
                p.face([lower[k],lower[nxt],mid[nxt],mid[k]],leaves)
                p.face([mid[k],mid[nxt],upper[nxt],upper[k]],leaves)
                p.face([upper[k],upper[nxt],(c,v,h+.052)],leaves)
    p.save()
    root['정문 서쪽 교명 담장 사진']=PHOTO
