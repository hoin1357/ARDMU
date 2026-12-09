"""Repair the twelve registered H3 frontage trees and the two photographed beds."""
from math import atan2, cos, sin, tau, pi, hypot
from pathlib import Path
from random import Random

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from campus_dem import ground_z
from ground_daylight import is_ground
from ground_planting import S, xy
from tree_detail import TreeMesh
from trees_faculty import child

PHOTO = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus4-1.jpg'
SIDE = 'https://m.blog.naver.com/money1950/224062473501 · 2025-10-31 사진 7'
ASSETS = Path(__file__).with_name('shot_planting_assets')
ROW = '3호관 광장면 · 식재 띠의 수관'
BED = '3호관 광장면 · 낮은 식재 띠'


def local_material(title, filename, mask=False):
    mat = bpy.data.materials.get(title)
    if mat:
        return mat
    mat = bpy.data.materials.new(title)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = .83
    bsdf.inputs['Specular IOR Level'].default_value = .22
    tex = nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(str(ASSETS/filename), check_existing=True)
    tex.image.pack()
    links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    if mask:
        cutoff = nodes.new('ShaderNodeMath')
        cutoff.operation = 'GREATER_THAN'
        cutoff.inputs[1].default_value = .43
        links.new(tex.outputs['Alpha'], cutoff.inputs[0])
        links.new(cutoff.outputs[0], bsdf.inputs['Alpha'])
        mat.use_backface_culling = False
    if not mask:
        normal = nodes.new('ShaderNodeTexImage')
        normal.image = bpy.data.images.load(str(ASSETS/(Path(filename).stem+'-normal.jpg')), check_existing=True)
        normal.image.colorspace_settings.name = 'Non-Color'
        normal.image.pack()
        bump = nodes.new('ShaderNodeNormalMap')
        bump.inputs['Strength'].default_value = .58
        links.new(normal.outputs['Color'],bump.inputs['Color'])
        links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])
    mat['사진'] = SIDE
    return mat


def floor_sampler(roots):
    pts, faces = [], []
    for group in ('LAND', 'SITE'):
        for obj in roots[group].children_recursive:
            if obj.type != 'MESH':
                continue
            indices = {i for i,m in enumerate(obj.data.materials) if is_ground(m)}
            if not indices:
                continue
            bounds = [obj.matrix_world @ Vector(v) for v in obj.bound_box]
            if max(p.y for p in bounds)<63 or min(p.y for p in bounds)>68:
                continue
            offset = len(pts)
            pts.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
            faces.extend(tuple(offset+k for k in p.vertices) for p in obj.data.polygons
                         if p.material_index in indices)
    tree = BVHTree.FromPolygons(pts,faces)
    def height(x,y):
        dem = ground_z(x,y)
        hit = tree.ray_cast(Vector((x,y,dem+1.8)),Vector((0,0,-1)),3.7)[0]
        return hit.z if hit is not None else dem
    return height


def center(obj, inds):
    return sum((obj.matrix_world @ obj.data.vertices[k].co for k in inds),Vector())/len(inds)


def surface(mesh, points, sides, mat, tex=.47, smooth=True):
    first = mesh.add(points)
    for face in sides:
        pts = [points[k] for k in face]
        n = (pts[1]-pts[0]).cross(pts[2]-pts[0])
        sideways = Vector((-n.y,n.x,0))
        if abs(n.z)>.72*n.length:
            uv = [(p.x/tex,p.y/tex) for p in pts]
        else:
            sideways.normalize()
            uv = [(p.dot(sideways)/tex,p.z/tex) for p in pts]
        mesh.face(tuple(first+k for k in face),uv,mat,smooth)


def lobe(mesh, rng, mid, rx, ry, down, up, turn, mat, rag=.045):
    # Dense clipped tufts in the October image have flat shaded undersides and
    # rounded, irregular shoulders. They terminate on visible lateral branches.
    n = 18
    phase = rng.uniform(0,tau)
    axis = Vector((cos(turn),sin(turn),0))
    side = Vector((-axis.y,axis.x,0))
    offset = rng.uniform(-.08,.08)
    points, faces = [], []
    rings = ((.20,-1.),(.72,-.85),(.93,-.47),(1.,-.10),(.95,.28),(.77,.59),(.49,.86),(.19,.98))
    for j,(radius,level) in enumerate(rings):
        for i in range(n):
            a = tau*i/n
            irregular = 1+rag*(.9*cos(3*a+phase)+.55*sin(5*a-phase)+.39*cos(7*a+.8*phase))
            h = (up if level>0 else down)*level
            p = mid + axis*(rx*(radius*irregular*cos(a)+offset*max(0,level))) + side*(ry*radius*irregular*sin(a))
            p.z += h+min(up,down)*rag*(cos(3*a+phase)+.59*sin(5*a+.9*j))*radius
            points.append(p)
            if j:
                k = (j-1)*n+i
                v = (j-1)*n+(i+1)%n
                faces.append((k,v,v+n,k+n))
    # Non-planar rings are capped with shallow triangle fans to avoid slivers.
    for b,sgn,h in ((0,-1,-down*1.015),((len(rings)-1)*n,1,up*1.01)):
        pole = mid+Vector((0.,0.,h))
        c = len(points)
        points.append(pole)
        for i in range(n):
            a, d = b+i, b+(i+1)%n
            faces.append((d,a,c) if sgn<0 else (a,d,c))
    surface(mesh,points,faces,mat,1.47 if mat==1 else 1.56)


def nearest_on_line(p,line):
    best = None
    for a,b in zip(line,line[1:]):
        v = b-a
        q = a+v*max(0,min(1,(p-a).dot(v)/max(v.length_squared,.00001)))
        if best is None or (p-q).length_squared < (p-best).length_squared:
            best = q
    return best


def add_tips(mesh,rng,mid,rx,ry,down,up,turn,n=36):
    for i in range(n):
        a = i*2.399963+turn
        elevation = rng.uniform(-.24,1.42)
        theta = a-turn
        off = Vector((rx*cos(theta)*cos(elevation),ry*sin(theta)*cos(elevation),0))
        p = mid+Vector((off.x*cos(turn)-off.y*sin(turn), off.x*sin(turn)+off.y*cos(turn),
                         (.88*up if elevation>0 else down)*sin(elevation)))
        direction = Vector((cos(a)*cos(elevation),sin(a)*cos(elevation),.36+.70*sin(elevation))).normalized()
        size = rng.uniform(.043,.079)
        raw = len(mesh.slots)
        mesh.spray(p-direction*.019,direction,size,size*1.05,rng.randrange(4),rng.uniform(-.8,.8),.04)
        mesh.slots[raw:] = [2]*(len(mesh.slots)-raw)


def model_crowns(obj,wood,tufts,height_at):
    caps = [p for p in obj.data.polygons if p.material_index==0 and len(p.vertices)==7]
    records = []
    for i in range(0,len(caps),2):
        bottom,last = caps[i:i+2]
        start = min(bottom.vertices)
        stop = caps[i+2].index if i+2<len(caps) else len(obj.data.polygons)
        # The first stalk of each tree is a seven-sided sequence of rings.
        end = max(last.vertices)+1
        line = [center(obj,range(k,k+7)) for k in range(start,end,7)]
        anchor = line[0]
        r = sum(((obj.matrix_world@obj.data.vertices[k].co)-anchor).length for k in bottom.vertices)/7
        u = round(anchor.x/S+362)
        broad = any(abs(u-value)<3 for value in (315,422,559))
        rng = Random(46131+u)
        floor = height_at(anchor.x,anchor.y)
        base = anchor.copy()
        base.z = floor-.065
        # Root position is a projection of the registered crown junction. Actual
        # contacts hidden by the hedge are labelled as approximate in the scene.
        direction = (line[1]-line[0]).normalized()
        neck = anchor+direction*.095
        low = base.lerp(anchor,.11)
        crotch = base.lerp(anchor,.56 if broad else .74)
        foot = max(.118 if broad else .084,r*(2.30 if broad else 1.72))
        wood.stem([base,low,crotch,anchor,neck],[foot*1.18,foot,foot*.83,r*1.035,r*.915],10)
        branch_caps = [p for p in obj.data.polygons[bottom.index:stop]
                       if p.material_index==0 and len(p.vertices)==5]
        high = line[-1].z-line[0].z
        major = []
        for a,b in zip(branch_caps[::2],branch_caps[1::2]):
            start_point = obj.matrix_world@a.center
            tip = obj.matrix_world@b.center
            major.append((start_point,tip))
            near = nearest_on_line(start_point,line)
            if (near-start_point).length > r*.65:
                wood.stem([near,start_point],[r*.54,r*.48],6)
        if broad:
            # Visible Y-fork on the tree immediately east of the central door.
            target = max(major[:max(4,len(major)//2)],key=lambda p:abs(p[1].x-anchor.x))[1]
            upper = target.lerp(anchor,.17)
            elbow = crotch.lerp(upper,.65)
            elbow.x += .08*(1 if upper.x>crotch.x else -1)
            wood.stem([crotch,elbow,upper,target],[foot*.72,foot*.49,r*.42,r*.15],9)
        else:
            for start_point,tip in major:
                span = max(.2,hypot(tip.x-anchor.x,tip.y-anchor.y))
                top = (tip.z-anchor.z) > high*.91
                rx = (.57 if top else .55) + span*(.20 if top else .22)
                ry = rx*(.89 if top else .76)
                up = high*(.276 if top else .159)*rng.uniform(.89,1.09)
                down = high*(.048 if top else .045)
                turn = atan2(tip.y-anchor.y,tip.x-anchor.x)
                mid = tip.copy()
                mid.z += down*.47
                if top:
                    mid.x = .68*mid.x+.32*anchor.x
                    mid.y = .68*mid.y+.32*anchor.y
                lobe(tufts,rng,mid,rx,ry,down,up,turn,1,.09)
                add_tips(tufts,rng,mid,rx,ry,down,up,turn,55)
        records.append((tuple(round(n,3) for n in anchor),round(floor,3),broad))
    # Those old cards depicted isolated, spread fans. Only the H3 clipped
    # foliage is replaced; the existing crown envelope and real trunk joints stay.
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    obsolete = [f for f in bm.faces if f.material_index in (2,3)]
    bmesh.ops.delete(bm,geom=obsolete,context='FACES')
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()
    obj['식재 사진'] = PHOTO+' · '+SIDE
    return records


def bed_shapes(base_mesh,tips,soil,height_at):
    # Photo rectified with the orthophoto's front edge and central path gap.
    # The bounding bed is registered, individual overlapping foliage within is
    # a height profile, not a surveyed count of shrubs.
    for lo,hi in ((188,385),(410,606)):
        x0,y0 = xy(lo,115.35)
        x1,y1 = xy(hi,106.)
        steps = round((x1-x0)/.7)
        rng = Random(lo)
        for i in range(steps):
            xa = x0+i*(x1-x0)/steps
            xb = x0+(i+1)*(x1-x0)/steps
            zs = [height_at(x,y)+.095 for x,y in ((xa,y0),(xb,y0),(xb,y1),(xa,y1))]
            base = [Vector((x,y,z)) for (x,y),z in zip(((xa,y0),(xb,y0),(xb,y1),(xa,y1)),zs)]
            surface(soil,base,[(0,1,2,3)],0,1.3,False)
            # Light stone upstand is continuous along the public frontage and
            # the returns at the doorway. Both are visible in the school photo.
            for ia,ib,dx,dy in [(0,1,0,.13)]+([(1,2,-.13,0)] if i==steps-1 and hi==385 else [])+([(3,0,.13,0)] if i==0 and lo==410 else []):
                a,b=base[ia],base[ib]
                up=Vector((0,0,.055))
                inner=Vector((dx,dy,0))
                low=Vector((0,0,-.12))
                strip=[a+low,b+low,b+up,a+up,a+inner+up,b+inner+up]
                surface(soil,strip,[(0,1,2,3),(3,2,5,4)],1,.72,False)
        # Photo 7 resolves a lower, slightly wavy connected row, with visibly
        # rounded ends at the central door. Lobes overlap rather than exposing
        # every shrub as a separate, equally sized plant.
        def canopy(x,y,rx,ry,height,index):
            z=height_at(x,y)+.083
            mid=Vector((x,y,z+height*.35))
            lobe(base_mesh,rng,mid,rx,ry,height*.34,height*.65,index,0,.063)
        # The front row is clipped on the path side. Most of its foliage
        # joins the next plant, with shallow dips instead of isolated spheres.
        count=round((x1-x0)/.26)
        verts=[]; faces=[]
        section=((.045,.13),(.045,.44),(.08,.71),(.15,.89),(.29,.98),
                 (.48,1.0),(.68,.94),(.87,.88),(.96,.67),(.965,.26),(.93,.12))
        m=len(section)
        for i in range(count+1):
            x=x0+.065+(x1-x0-.13)*i/count
            h=.55+.058*sin(x*.55)+.055*sin(x*1.63+.7)+.025*sin(x*2.91)
            # A staggered but continuous row sits behind the low front clipping.
            depth=(y1-y0-.15)
            end=min(1.,(x-x0)/.57,(x1-x)/.57)
            end=.56+.44*sin(.5*pi*max(0,end))
            for j,(u,v) in enumerate(section):
                front=.085+.09*sin(x*1.24+.4)+.03*sin(x*3.11)
                d=(u-.5)*end+.5
                y=y0+.035+depth*d+front*(1-u)**2
                w=h*(v+.055*sin(x*1.63+4*u)+.027*sin(x*3.51-2.2*u))
                w+=.09*u*sin(x*.69+1.15)+.025*sin(6*u+1.7*x)
                verts.append(Vector((x,y,height_at(x,y)+.105+w*end)))
                if i and j:
                    k=i*m+j
                    faces.append((k-m-1,k-1,k,k-m))
        faces.append(tuple(range(m)))
        faces.append(tuple(reversed(range(count*m,(count+1)*m))))
        surface(base_mesh,verts,faces,0,1.56)
        xx=x0+2.1
        while xx<x1-1.:
            rx=rng.uniform(.67,1.07)
            canopy(xx,y0+1.26,rx,.68,rng.uniform(.59,.82),rng.uniform(-.18,.18))
            xx+=rng.uniform(2.4,4.2)
        # Higher, round shrub at the inside end, visible on both sides of the door.
        x=x1-1.06 if hi==385 else x0+1.06
        canopy(x,y0+1.11,.91,.91,.95,0)
    # Replace the separately-generated old straight-edge shoots with occasional
    # fine shoots following the new outline of the front row.
    for i in range(0,len(base_mesh.faces),103):
        face=base_mesh.faces[i]
        pt=sum((base_mesh.xyz[j] for j in face),Vector())/len(face)
        if pt.z<height_at(pt.x,pt.y)+.41:
            continue
        a=rng.uniform(0,tau)
        d=Vector((.60*cos(a),.60*sin(a),.75))
        start=len(tips.slots)
        tips.spray(pt-d*.009,d,.063,.065,rng.randrange(4),rng.uniform(-.4,.4),.05)
        tips.slots[start:]=[0]*(len(tips.slots)-start)


def apply(roots):
    land=roots['LAND']
    if land.get('3호관 식재 접합'):
        return
    bpy.context.view_layer.update()
    height_at=floor_sampler(roots)
    trees=[ob for ob in land.children_recursive if ob.type=='MESH' and ob.get('부위')==ROW]
    hedges=[ob for ob in land.children_recursive if ob.type=='MESH' and ob.get('부위')==BED]
    hedge=next(o for o in hedges if o.get('component_role')!='vegetation_detail')
    old_tips=next(o for o in hedges if o.get('component_role')=='vegetation_detail')
    bark=bpy.data.materials['수목 · 광장의 얼룩 껍질']
    leaf=local_material('3호관 · 전정 수관의 현장 잎', 'topiary.jpg')
    fringe=local_material('3호관 · 전정 수관의 현장 잎끝', 'topiary-tips.png',True)
    hedge_mat=local_material('3호관 · 낮은 관목의 현장 잎', 'hedge.jpg')
    wood,tufts,base_mesh,tips,soil=(TreeMesh() for _ in range(5))
    records=[]
    for tree in trees:
        records.extend(model_crowns(tree,wood,tufts,height_at))
    if len(records)!=12:
        raise ValueError(f'Expected 12 registered H3 crowns, saw {len(records)}')
    # The twelve registrations are canopy positions, not field-surveyed stems.
    origin=Vector((14.13,65.65,12.95))
    for mesh,title,mats in ((wood,'3호관 화단 · 지면부터 이어진 줄기',(bark,)),
                            (tufts,'3호관 화단 · 전정 가지끝의 둥근 수관',(bark,leaf,fringe))):
        obj=child(land,title,origin)
        obj['부위']=title
        mesh.replace(obj,mats)
        obj['사진']=PHOTO+' · '+SIDE
        obj['미확인']='가려진 밑동은 항공사진에 등록된 각 수관 축을 땅에 접합한 표현. 정확한 줄기 좌표·수종·가지 방향 미확인.'
    bed_shapes(base_mesh,tips,soil,height_at)
    base_mesh.replace(hedge,(hedge_mat,))
    old_tip_mat=old_tips.data.materials[0]
    tips.replace(old_tips,(old_tip_mat,))
    from ground_finish import material as ground_material, BASE_UV
    bed=child(land,'3호관 화단 · 흙과 보도 쪽 밝은 경계석',origin)
    soil.replace(bed,(ground_material('loam'),ground_material('stone')))
    bed.data.uv_layers[0].name=BASE_UV
    bed['부위']='3호관 화단 · 보도 접합부'
    bed['사진']=PHOTO+' · '+SIDE
    bed['미확인']='경계석 높이·두께는 사진 비례. 보이지 않는 건물 쪽 뒷면 미확인.'
    land['3호관 식재 접합']=len(records)
    print('H3 registered planted stems -> local soil, clipped crowns and planted verge:',records,flush=True)
    bpy.context.view_layer.update()
    return records
