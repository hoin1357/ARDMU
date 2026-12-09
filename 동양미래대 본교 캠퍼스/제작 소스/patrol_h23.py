"""Public entrance details observed in DMU's front photograph and access guide."""
import json
import math
from pathlib import Path

import bpy
from mathutils import Vector, geometry

from campus_mesh import rgb_material

SCHOOL = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus4-1.jpg'
GUIDE = 'https://www.dongyang.ac.kr/sites/dongyang/files/guide_for_handicapped_student20240311.pdf#page=9'
ASSETS = Path(__file__).resolve().with_name('patrol_h23_assets')


class Geometry:
    def __init__(self):
        self.verts, self.faces, self.slots, self.mats, self.uv = [], [], [], [], []

    def part(self, verts, faces, mat, uv=None):
        if mat not in self.mats:
            self.mats.append(mat)
        start=len(self.verts)
        self.verts.extend(verts)
        for face in faces:
            self.faces.append(tuple(start+i for i in face))
            self.slots.append(self.mats.index(mat))
            self.uv.append(uv)

    def box(self,x0,x1,y0,y1,z0,z1,mat):
        verts=[(x,y,z) for z in (z0,z1) for x,y in ((x0,y0),(x1,y0),(x1,y1),(x0,y1))]
        self.part(verts,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat)

    def disc(self,x,y,z0,z1,r,mat,segments=32):
        verts=[(x+r*math.cos(i*math.tau/segments),y+r*math.sin(i*math.tau/segments),z)
               for z in (z0,z1) for i in range(segments)]
        faces=[tuple(reversed(range(segments))),tuple(range(segments,2*segments))]
        faces.extend((i,(i+1)%segments,(i+1)%segments+segments,i+segments) for i in range(segments))
        self.part(verts,faces,mat)

    def finish(self,root,collection,name,role='facade_detail'):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts,[],self.faces)
        for mat in self.mats:
            mesh.materials.append(mat if isinstance(mat,bpy.types.Material) else rgb_material(mat))
        uv=mesh.uv_layers.new(name='사진 부분') if any(self.uv) else None
        for poly,slot,coords in zip(mesh.polygons,self.slots,self.uv):
            poly.material_index=slot
            if coords:
                for idx,xy in zip(poly.loop_indices,coords):
                    uv.data[idx].uv=xy
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        collection.objects.link(obj)
        obj.parent=root
        obj.matrix_parent_inverse=root.matrix_world.inverted()
        obj['부위']=name
        obj['사진']=SCHOOL+' · '+GUIDE
        obj['component_role']=role
        return obj


def glazing_material():
    mat=bpy.data.materials.new('3호관 · 학교 사진의 현관 유리 반사')
    mat.use_nodes=True
    tree=mat.node_tree
    bsdf=tree.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value=.28
    source=tree.nodes.new('ShaderNodeTexImage')
    source.image=bpy.data.images.load(str(ASSETS/'h3-glass.jpg'),check_existing=True)
    source.image.pack()
    tree.links.new(source.outputs['Color'],bsdf.inputs['Base Color'])
    return mat


def number_sculpture(root,collection,floor):
    points=json.loads((ASSETS/'h3-number.json').read_text(encoding='utf-8'))
    ring=[Vector((3.22+1.56*x,0,floor+1.56*z)) for x,z in points]
    # The blue front silhouette follows the connected blue area in the
    # university's frontal photo. Keep it an actual solid when viewed from the side.
    g=Geometry()
    triangles=geometry.tessellate_polygon([ring])
    front=[(p.x,64.36,p.z) for p in ring]
    back=[(p.x,64.57,p.z) for p in ring]
    g.part(front,[tuple(reversed(t)) for t in triangles],'1555aa')
    g.part(back,triangles,'174782')
    n=len(ring)
    g.part(front+back,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],'224f89')
    return g.finish(root,collection,'3호관 · 사진 윤곽을 딴 입체 숫자 3')


def align_entrance_beds(land):
    """Move the two inner bed edges seen from the central plaza, in place."""
    if land.get('3호관 현관 양옆 화단'):
        return
    # In the university front shot the right curb starts outside the silver
    # post. In the previous mesh it starts two metres inside the doorway.
    bed='3호관 광장면 · 낮은 식재 띠'
    for obj in land.children_recursive:
        label=obj.get('부위')
        if obj.type!='MESH' or label not in (bed,'3호관 화단 · 보도 접합부'):
            continue
        transform=obj.matrix_world
        inverse=transform.inverted()
        for v in obj.data.vertices:
            p=transform@v.co
            if 10.65 < p.x < 19.2:
                p.x+=2.02*min(1,(19.2-p.x)/7.40)
            elif label==bed and 2.4 < p.x < 5.35 and p.y<65.80:
                # The sign is at the front lip, with low greenery behind it.
                weight=min(1.,(p.x-2.4)/.55,(5.35-p.x)/.55)
                p.y+=.35*weight*min(1.,(65.80-p.y)/.6)
            else:
                continue
            v.co=inverse@p
        obj.data.update()
    land['3호관 현관 양옆 화단']=SCHOOL


def hall3(root):
    if root.get('광장 주출입구 대조'):
        return
    parts={obj.get('부위'):obj for obj in root.children}
    collection=parts['중앙 출입구의 그늘'].users_collection[0]
    for name in ('중앙 현관 윗유리','중앙 현관 유리','중앙 현관 회색 문틀','중앙 현관 차양 받침','광장 전면 파란 3 표지'):
        if name in parts:
            bpy.data.objects.remove(parts[name],do_unlink=True)
    # Surface samples at both front posts are 12.92 m. The original generic
    # facade began at 12.50 m, under the paved plaza.
    base=12.92
    slab=base+.08
    soffit=15.20
    g=Geometry()
    # Deep jambs, light central pier and two independent door banks.
    for left,right in ((5.59,6.44),(9.18,9.68),(12.42,13.36)):
        g.box(left,right,67.53,67.85,slab,soffit,'a9a79b')
        g.box(left+.015,right-.015,67.515,67.537,slab+.79,slab+.804,'827f76')
    window=glazing_material()
    bottom=slab+.035
    rail=14.88
    for bank,(left,right) in enumerate(((6.44,9.18),(9.68,12.42))):
        g.box(left,right,67.845,67.90,bottom,soffit,'2d302c')
        for cut in (left,right):
            g.box(cut-.026,cut+.026,67.65,67.86,bottom,soffit,'51534c')
        widths=(.17,.33,.33,.17)
        x=left
        for i,width in enumerate(widths):
            nx=x+(right-left)*width
            u=(bank*4+i)/8
            g.part([(x,67.78,bottom),(nx,67.78,bottom),(nx,67.78,rail),(x,67.78,rail)],
                   [(0,1,2,3)],window,[(u+.003,.01),(u+.122,.01),(u+.122,.99),(u+.003,.99)])
            if i:
                g.box(x-.019,x+.019,67.63,67.79,bottom,rail,'a09a80')
            g.box(x+.012,nx-.012,67.69,67.80,bottom,bottom+.043,'a09a80')
            x=nx
        g.box(left,right,67.63,67.80,rail-.026,rail+.035,'aaa998')
        g.box(left,right,67.73,67.82,rail+.036,soffit-.06,'535b54')
        g.box(left,right,67.62,67.79,soffit-.075,soffit-.035,'6e7269')
    # The two light disks and the shadowed ceiling are visible together in
    # the access guide. Actual lamp make, lens depth and light output are unknown.
    g.box(5.66,13.35,64.12,67.81,soffit-.054,soffit+.007,'434647')
    for x in (7.55,11.67):
        g.disc(x,65.54,soffit-.077,soffit-.052,.83,'7e827d',48)
        g.disc(x,65.54,soffit-.082,soffit-.077,.792,'e1ddc7',48)
    for x in (5.84,13.17):
        g.disc(x,64.30,base,soffit,.121,'b3b6b3')
        g.disc(x,64.30,base,slab+.043,.145,'72746e')
    g.finish(root,collection,'3호관 · 두 현관 문틀과 중앙 기둥·차양 아래 원형판')
    g=Geometry()
    # Warm threshold tiles enclosed by the canopy. The narrow dark joints
    # are the base seen between separate tile top faces.
    l,r,y0,y1=5.73,13.29,64.08,67.65
    g.box(l,r,y0,y1,base-.04,slab-.012,'a38b7c')
    palette=('c9a995','c6a490','cdab98','c7a593','ceaf9d')
    nx,ny=10,5
    for j in range(ny):
        for i in range(nx):
            a=l+(r-l)*i/nx+.007;b=l+(r-l)*(i+1)/nx-.007
            c=y0+(y1-y0)*j/ny+.007;d=y0+(y1-y0)*(j+1)/ny-.007
            g.box(a,b,c,d,slab-.013,slab,palette[(3*i+2*j+i*j)%len(palette)])
    g.finish(root,collection,'3호관 · 현관 앞 살구색 타일 단','walk_surface')
    g=Geometry()
    warning='dcb22d';raised='e9c243';cx=11.02
    for a,b,c,d in ((cx-.85,cx+.85,64.30,64.61),(cx-.22,cx+.22,64.61,66.50),(cx-.84,cx+.84,67.03,67.35)):
        g.box(a,b,c,d,slab+.003,slab+.014,warning)
        if b-a<.7:
            for k in range(5):
                x=a+.045+k*.085
                g.box(x,x+.018,c+.01,d-.01,slab+.014,slab+.020,raised)
        else:
            for i in range(16):
                for j in range(3):
                    g.disc(a+.055+i*.104,c+.058+j*.102,slab+.014,slab+.021,.019,raised,6)
    g.finish(root,collection,'3호관 · 오른쪽 출입문 앞 점형·선형 유도 블록')
    number_sculpture(root,collection,slab)
    root['광장 주출입구 대조']=SCHOOL+' · '+GUIDE
    root['광장 주출입구 확인 범위']='두 갈래 유리 출입구, 중앙 돌기둥, 밝은 원형판 두 개, 원통 기둥, 살구색 타일, 오른쪽 점자블록, 입체 숫자 삼. 실측 자료가 없어 크기와 깊이는 사진 비례. 실내·게시물 글·원형판 용도 미확인.'


def apply(roots):
    hall3(roots['H3'])
    align_entrance_beds(roots['LAND'])
    from patrol_h2_detail import apply as hall2
    hall2(roots)
