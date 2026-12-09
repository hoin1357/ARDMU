"""Construct independent, metrically registered Blender buildings and landscape."""
from collections import defaultdict
import json
import math
import re

import bpy
from mathutils import Vector


HALL_NAMES = {
    **{f'H{i}': f'{i}호관' for i in range(2,9)},
    'LAND': '캠퍼스 지면과 운동장',
}
COLORS = {}


def rgb_material(code):
    code=code.strip().lstrip('#').lower()
    if not re.fullmatch('[0-9a-f]{6}',code):
        raise ValueError(f'Expected an RGB hex color, got {code!r}')
    if code not in COLORS:
        channels=[int(code[i:i+2],16)/255 for i in (0,2,4)]
        rgba=tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in channels)+(1,)
        mat=bpy.data.materials.new('캠퍼스 외장 · '+code.upper())
        mat.diffuse_color=rgba
        mat.use_nodes=True
        bsdf=mat.node_tree.nodes.get('Principled BSDF')
        bsdf.inputs['Base Color'].default_value=rgba
        bsdf.inputs['Roughness'].default_value=.60
        COLORS[code]=mat
    return COLORS[code]


def signed_area(p):
    return sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(p,p[1:]+p[:1]))/2


def ring(points):
    pts=[]
    for x,y in points:
        q=(float(x),float(y))
        if not pts or math.dist(q,pts[-1])>1e-7:
            pts.append(q)
    if pts and math.dist(pts[0],pts[-1])<1e-7:
        pts.pop()
    if len(pts)<3 or abs(signed_area(pts))<1e-10:
        raise ValueError('At least three distinct footprint points are required')
    return pts if signed_area(pts)>0 else list(reversed(pts))


def new_collection(parent,name):
    collection=bpy.data.collections.new(name)
    parent.children.link(collection)
    return collection


class Hall:
    def __init__(self,key,record,parent_collection):
        self.key=key
        self.data=record
        self.poly=ring(record['polygon']) if record.get('polygon') else []
        self.z0=record.get('grade_z')
        self.z1=record.get('roof_z')
        self.name=record.get('name') or HALL_NAMES.get(key,key)
        self.collection=new_collection(parent_collection,key+' · '+self.name)
        self.root=bpy.data.objects.new(key+' · '+self.name, None)
        self.collection.objects.link(self.root)
        self.root.empty_display_size=.7
        self.root['campus_id']=key
        self.root['campus_group']='main'
        self.root['room_enabled']=False
        self.root['access_mode']='exterior'
        if self.poly:
            self.root.location=(*[sum(p[i] for p in self.poly)/len(self.poly) for i in (0,1)],self.z0 or 0.)
        self.root['편집 단위']='미터'
        self.details=new_collection(self.collection,'외부 부재 · '+self.name)
        self.bodies=new_collection(self.collection,'건물 외피 · '+self.name) if self.poly else self.details
        self.geometry=defaultdict(lambda: ([],[]))
        self.roles={}
        if self.z0 is not None:
            self.note('base_z',float(self.z0))
        if self.z1 is not None:
            self.note('eave_z',float(self.z1))
        for attr,field in [('sources','배치 근거'),('uncertainty','미확인 범위')]:
            if field_value:=record.get(attr):
                self.note(field,field_value)

    def note(self,key,text):
        if isinstance(text,(dict,list,tuple)):
            text=json.dumps(text,ensure_ascii=False)
        self.root[key]=text

    def mesh(self,label,verts,faces,color):
        verts=[tuple(float(x) for x in point) for point in verts]
        if not verts or any(len(v)!=3 or not all(map(math.isfinite,v)) for v in verts):
            raise ValueError(f'{self.key} {label}: invalid coordinates')
        target,indices=self.geometry[(label,color)]
        offset=len(target)
        target.extend(verts)
        for face in faces:
            if len(face)<3 or any(i<0 or i>=len(verts) for i in face):
                raise ValueError(f'{self.key} {label}: invalid face')
            indices.append(tuple(i+offset for i in face))

    def face(self,label,points,color):
        points=list(points)
        self.mesh(label,points,[tuple(range(len(points)))],color)

    def prism(self,label,polygon,zbottom,ztop,color):
        poly=ring(polygon)
        if ztop<zbottom:
            raise ValueError(f'{label}: top beneath base')
        if ztop==zbottom:
            return self.face(label,[(x,y,ztop) for x,y in poly],color)
        n=len(poly)
        coords=[(x,y,z) for z in (zbottom,ztop) for x,y in poly]
        faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
        faces.extend((i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n))
        self.mesh(label,coords,faces,color)

    def box(self,label,a,b,color):
        x,y,z=a
        X,Y,Z=b
        self.prism(label,[(x,y),(X,y),(X,Y),(x,Y)],min(z,Z),max(z,Z),color)

    def edge(self,i):
        a=self.poly[i]
        b=self.poly[(i+1)%len(self.poly)]
        dx,dy=b[0]-a[0],b[1]-a[1]
        length=math.hypot(dx,dy)
        return a,b,length,(dy/length,-dx/length)

    def point(self,i,u,z,offset=0):
        a,b,_,out=self.edge(i)
        return (a[0]+u*(b[0]-a[0])+offset*out[0],a[1]+u*(b[1]-a[1])+offset*out[1],z)

    def panel(self,label,i,u0,u1,z0,z1,color,offset=.04,depth=.02):
        p=[self.point(i,u,z,offset+depth) for u,z in ((u0,z0),(u1,z0),(u1,z1),(u0,z1))]
        if depth<=0:
            return self.face(label,p,color)
        back=[self.point(i,u,z,offset) for u,z in ((u0,z0),(u1,z0),(u1,z1),(u0,z1))]
        self.mesh(label,p+back,[(0,1,2,3),(7,6,5,4),(1,0,4,5),(2,1,5,6),(3,2,6,7),(0,3,7,4)],color)

    def shell(self,poly,z0,z1,label='본체',wall='#c6c9c5',roof='#bec2be'):
        poly=ring(poly)
        if z1 is None or z0 is None or z1<=z0:
            raise ValueError(f'{self.key} shell has no substantiated vertical bounds')
        name=label+' · 외곽'
        self.roles[name]='footprint_shell'
        self.face(name,[(x,y,z0) for x,y in reversed(poly)],wall)
        for a,b in zip(poly,poly[1:]+poly[:1]):
            self.face(name,[(*a,z0),(*b,z0),(*b,z1),(*a,z1)],wall)
        top=label+' · 지붕'
        self.roles[top]='roof_outline'
        self.face(top,[(x,y,z1) for x,y in poly],roof)

    def finish(self):
        for (label,color),(verts,faces) in self.geometry.items():
            low=[min(p[i] for p in verts) for i in range(3)]
            high=[max(p[i] for p in verts) for i in range(3)]
            origin=Vector(tuple((a+b)/2 for a,b in zip(low,high)))
            mesh=bpy.data.meshes.new(self.name+' · '+label)
            mesh.from_pydata([(p[0]-origin.x,p[1]-origin.y,p[2]-origin.z) for p in verts],[],faces)
            mesh.materials.append(rgb_material(color))
            mesh.update()
            role=self.roles.get(label,'grounds' if self.key=='LAND' else 'facade_detail')
            obj=bpy.data.objects.new(self.name+' · '+label,mesh)
            (self.bodies if role in ('footprint_shell','roof_outline') else self.details).objects.link(obj)
            obj.parent=self.root
            obj.location=origin-self.root.location
            obj['부위']=label
            obj['campus_part']=role
            obj['component_role']=role
        self.geometry.clear()
