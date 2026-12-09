"""The street-facing inscription stone and clipped planting in the H2 court."""
from pathlib import Path
from math import cos, sin, pi
import bpy
import bmesh
from mathutils import Vector
from campus_dem import ground_z
from ground_finish import material as finish_material
from shot_terrain import photo_material

ASSETS = Path(__file__).with_name('patrol_gate_assets')
ROAD = 'https://map.kakao.com/?panoid=1213084044&pan=8&tilt=5&zoom=3'
SECOND = 'https://map.kakao.com/?panoid=1213084028&pan=334.5&tilt=32.8&zoom=1'
EVIDENCE = ROAD + ' | ' + SECOND + ' | https://smap.seoul.go.kr/ | https://map.vworld.kr/'
CENTER = (92.0, 61.30)
# North-to-south imagery shows the pale stone at the corner of the clipped hedge.
# Measured from the two orthophotos, with roughly one metre registration uncertainty.
BORDER = [(84.3,60.93),(86.7,60.52),(89.0,60.35),(91.38,60.22),
          (92.38,60.24),(92.92,60.44),(93.26,60.82),(93.44,61.46),
          (93.45,62.45),(93.37,63.62),(93.19,64.94),(92.97,66.13)]
EXISTING_END=(90.39,67.10)

def matte(name,color,texture=None):
    m=bpy.data.materials.get(name)
    if m:return m
    m=bpy.data.materials.new(name);m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*color,1)
    b.inputs['Roughness'].default_value=.92
    if texture:
        node=m.node_tree.nodes.new('ShaderNodeTexImage')
        node.image=bpy.data.images.load(str(ASSETS/texture),check_existing=True);node.image.pack()
        m.node_tree.links.new(node.outputs['Color'],b.inputs['Base Color'])
    return m

def mesh(root,name,verts,polys,mats,slots,uvs=None):
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],polys);data.update()
    obj=bpy.data.objects.new(name,data);root.users_collection[0].objects.link(obj);obj.parent=root
    for mat in mats:data.materials.append(mat)
    layer=data.uv_layers.new(name='UVMap')
    for poly,slot in zip(data.polygons,slots):
        poly.material_index=slot
        for k,i in enumerate(poly.loop_indices):
            vx=data.vertices[data.loops[i].vertex_index].co
            layer.data[i].uv=uvs[poly.index][k] if uvs else (vx.x*.8,vx.y*.8+vx.z*.48)
    obj['부위']=name;obj['근거']=EVIDENCE;obj['component_role']='surface_detail'
    return obj

def surface_sampler(land):
    objects=[o for o in land.children_recursive if o.type=='MESH' and o.get('부위','').startswith('지면 · ')]
    near=[]
    for o in objects:
        m=o.matrix_world
        bb=[m@Vector(i) for i in o.bound_box]
        if max(v.x for v in bb)>82 and min(v.x for v in bb)<96 and max(v.y for v in bb)>58 and min(v.y for v in bb)<69:
            near.append((o,m,m.inverted()))
    def height(x,y):
        top=Vector((x,y,100));down=Vector((0,0,-1));hits=[]
        for o,mat,inv in near:
            ok,p,_,_=o.ray_cast(inv@top,inv.to_3x3()@down)
            if ok:hits.append((mat@p).z)
        return max(hits) if hits else ground_z(x,y)
    return height

def stone(land,z):
    x,y=CENTER
    # Project the actual photographed boundary and its two lines of print, without
    # transliterating the letters. The orthophoto exposes the slant of the long axis.
    edge=[(7,38),(12,41),(21,42),(39,43),(54,44),(64,43),(66,38),(66,25),
          (64,15),(60,9),(53,5),(44,3),(33,1),(21,1),(12,2),(5,4),(1,8),(1,14),(3,25)]
    width,height=1.98,1.34
    forward=(.32,-.947);right=(.947,.32)
    base=z(x,y)+.90
    def vertex(px,py,depth):
        u=(px/68-.5)*width
        return (x+u*right[0]+depth*forward[0],y+u*right[1]+depth*forward[1],base+(1-py/46)*height)
    n=len(edge)
    verts=[vertex(px,py,d) for d in (.29,-.29) for px,py in edge]
    polys=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]
    uvs=[[(px/68,1-py/46) for px,py in edge],[(0,0)]*n]
    for i in range(n):
        j=(i+1)%n;polys.append((i,i+n,j+n,j));uvs.append([(0,0)]*4)
    visible=matte('정문 · 표석에 실제로 새긴 글과 돌결',(.48,.47,.42),'gate-stone-face.png')
    hidden=matte('미확인 · 2호관 화단 표석 뒤·옆면',(.40,.40,.36))
    obj=mesh(land,'2호관 안마당 · 정문을 향한 자연석과 두 줄 글씨',verts,polys,[visible,hidden],[0]+[1]*(len(polys)-1),uvs)
    obj['미확인']='정사영상 정합 약 1m. 수풀 아래로 가려진 밑동과 뒤쪽의 윤곽·각인 미확인. 글씨 판독 및 임의 복원 없음.'

def adjust_curb(land,z):
    # Remove only the old V4 SE return, whose corner falls west of both orthophotos.
    old=next((o for o in land.children_recursive if o.type=='MESH' and o.get('부위')=='2호관 안마당 · 사진의 분홍 돌 화단 턱'),None)
    if old:
        bm=bmesh.new();bm.from_mesh(old.data)
        trim=[]
        for face in bm.faces:
            c=old.matrix_world @ face.calc_center_median()
            if 84.31<c.x<91 and 60.4<c.y<67.4:trim.append(face)
        if trim:bmesh.ops.delete(bm,geom=trim,context='FACES')
        bm.to_mesh(old.data);old.data.update();bm.free()
    verts=[];polys=[];uvs=[]
    def quad(points,uv):
        i=len(verts);verts.extend(points);polys.append((i,i+1,i+2,i+3));uvs.append(uv)
    border=BORDER+[EXISTING_END]
    for p,q in zip(border,border[1:]):
        a=Vector(p);b=Vector(q);length=(b-a).length
        d=(b-a).normalized();inward=Vector((-d.y,d.x))
        segments=max(1,round(length/.82))
        for j in range(segments):
            s=a+(b-a)*j/segments+d*.006;t=a+(b-a)*(j+1)/segments-d*.006
            points=[s,t,t+inward*.2,s+inward*.2]
            low=[(v.x,v.y,z(v.x,v.y)-.025) for v in points]
            high=[(x,y,h+.33) for x,y,h in low]
            quad([low[0],low[1],high[1],high[0]],[(0,0),(1,0),(1,1),(0,1)])
            quad(high,[(0,0),(1,0),(1,.2),(0,.2)])
            quad([low[2],low[3],high[3],high[2]],[(1,0),(0,0),(0,1),(1,1)])
    o=mesh(land,'2호관 정문 화단 · 정사영상에 맞춘 남동쪽 굽은 돌턱',verts,polys,[photo_material('curb')],[0]*len(polys),uvs)
    o['미확인']='돌턱 형상은 항공·현장 사진 기준이며 단면과 이음 간격은 사진 비례.'

def hedge(land,z):
    # The continuous low green border is visible in both street photos. Its inner
    # side disappears into the rest of the bed; stop the mark at that overlap.
    edge=BORDER[:-1]
    verts=[];polys=[];uvs=[]
    for i,p in enumerate(edge):
        A=Vector(edge[max(0,i-1)]);B=Vector(edge[min(len(edge)-1,i+1)])
        inward=Vector((A.y-B.y,B.x-A.x)).normalized();start=Vector(p)
        for d,h in ((.23,.25),(.26,.58),(.39,.76),(.65,.85),(1.22,.87),(1.53,.73),(1.6,.29)):
            a=start+d*inward;verts.append((a.x,a.y,z(a.x,a.y)+h))
    for i in range(len(edge)-1):
        for j in range(6):
            k=7*i+j;ids=(k,k+7,k+8,k+1);polys.append(ids)
            uv=[(verts[t][0]*.92+verts[t][1]*.35,verts[t][1]*.45+verts[t][2]) for t in ids];uvs.append(uv)
    leaf=matte('정문 · 표석 앞 낮은 생울타리 사진',(.14,.21,.12),'gate-hedge.png')
    o=mesh(land,'2호관 정문 화단 · 표석 앞 생울타리',verts,polys,[leaf],[0]*len(polys),uvs)
    for poly in o.data.polygons:poly.use_smooth=True
    o['미확인']='화단 둘레의 수관 범위와 높이는 사진 비례. 각 포기의 뿌리 위치, 수종 미확인.'

def apply(roots):
    land=roots['LAND']
    if land.get('정문 남동 화단 표석')==5:return
    bpy.context.view_layer.update()
    z=surface_sampler(land)
    stone(land,z);adjust_curb(land,z);hedge(land,z)
    land['정문 남동 화단 표석']=5