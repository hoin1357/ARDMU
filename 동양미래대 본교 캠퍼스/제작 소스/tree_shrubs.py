"""Detail the surfaces of photographed trimmed hedges, retaining their measured footprint."""
from pathlib import Path
import hashlib
import math
import random

import bpy
from mathutils import Vector


ASSETS = Path(__file__).resolve().parent/'tree_assets'
PHOTO_PLANTERS = 'https://m.blog.naver.com/money1950/224062473501'
PHOTO_ENTRANCE = 'https://www.youtube.com/watch?v=Mqz-5McRxAs&t=122s'
PHOTO_HALLS = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus3-1.jpg · https://www.dongyang.ac.kr/sites/dmu/images/sub/campus4-1.jpg'


def image_file(filename):
    image = bpy.data.images.load(str(ASSETS/filename),check_existing=True)
    if image.packed_file is None:
        image.pack()
    return image


def greenery_material(name,filename,masked=False):
    mat=bpy.data.materials.get(name)
    if mat:
        return mat
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=(.054,.075,.029,1)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    links=mat.node_tree.links
    bsdf=nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value=.68 if masked else .79
    bsdf.inputs['Specular IOR Level'].default_value=.34
    tex=nodes.new('ShaderNodeTexImage')
    tex.image=image_file(filename)
    tex.extension='CLIP' if masked else 'REPEAT'
    tex.interpolation='Linear'
    links.new(tex.outputs['Color'],bsdf.inputs['Base Color'])
    if not masked:
        density=nodes.new('ShaderNodeTexImage')
        density.image=image_file('hedge_surface.jpg')
        density.image.colorspace_settings.name='Non-Color'
        channels=nodes.new('ShaderNodeSeparateColor')
        links.new(density.outputs['Color'],channels.inputs[0])
        links.new(channels.outputs['Green'],bsdf.inputs['Roughness'])
        links.new(channels.outputs['Blue'],bsdf.inputs['Metallic'])
        normal_tex=nodes.new('ShaderNodeTexImage')
        normal_tex.image=image_file('hedge_normal.jpg')
        normal_tex.image.colorspace_settings.name='Non-Color'
        bump=nodes.new('ShaderNodeNormalMap')
        bump.inputs['Strength'].default_value=.59
        links.new(normal_tex.outputs['Color'],bump.inputs['Color'])
        links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])
    if masked:
        mat.use_backface_culling=False
        mat.surface_render_method='DITHERED'
        clip=nodes.new('ShaderNodeMath')
        clip.operation='GREATER_THAN'
        clip.inputs[1].default_value=.4
        links.new(tex.outputs['Alpha'],clip.inputs[0])
        links.new(clip.outputs['Value'],bsdf.inputs['Alpha'])
    return mat


def eligible(obj,key):
    label=obj.get('부위','')
    if key=='LAND' and ('생울타리' in label or label=='3호관 광장면 · 낮은 식재 띠'):
        return set(range(len(obj.data.materials))),PHOTO_HALLS,'campus'
    if key=='HQ' and obj.name.startswith('현관 옆 사진에 보이는 낮은 생울타리'):
        return set(range(len(obj.data.materials))),PHOTO_ENTRANCE,'entrance'
    if key=='SITE':
        indices={i for i,mat in enumerate(obj.data.materials) if mat and
                 mat.name in ('동쪽 화단 · 관목','동쪽 화단 · 윗잎')}
        if indices:
            return indices,PHOTO_PLANTERS,'planter'
    return set(),'',None


def surface_coordinates(obj,indices,base):
    mesh=obj.data
    uv=mesh.uv_layers.active or mesh.uv_layers.new(name='UVMap')
    normal_matrix=obj.matrix_world.to_3x3().inverted().transposed()
    positions=[obj.matrix_world@v.co for v in mesh.vertices]
    for poly in mesh.polygons:
        if poly.material_index not in indices:
            continue
        n=(normal_matrix@poly.normal).normalized()
        tangent=Vector((-n.y,n.x,0)).normalized()
        for li in poly.loop_indices:
            pos=positions[mesh.loops[li].vertex_index]
            pair=(pos.x,pos.y) if abs(n.z)>.62 else (pos.dot(tangent),pos.z)
            uv.data[li].uv=(pair[0]/.91,pair[1]/.91)
    for index in indices:
        mesh.materials[index]=base
    return positions


def sampled_surfaces(obj,indices,positions):
    mesh=obj.data
    mesh.calc_loop_triangles()
    surfaces=[]
    for tri in mesh.loop_triangles:
        if mesh.polygons[tri.polygon_index].material_index not in indices:
            continue
        a,b,c=(positions[i] for i in tri.vertices)
        normal=(b-a).cross(c-a)
        area=normal.length*.5
        if area<1e-7:
            continue
        normal.normalize()
        if normal.z>-.18:
            surfaces.append((a,b,c,normal,area))
    return surfaces


def trim_ridge_samples(surfaces,rng):
    """Sprouts at actual top/side intersections, accounting for split vertices."""
    edges={}
    for a,b,c,n,_ in surfaces:
        for start,end in ((a,b),(b,c),(c,a)):
            key=tuple(sorted(tuple(round(v,4) for v in p) for p in (start,end)))
            if key not in edges:
                edges[key]=[start,end,[]]
            edges[key][2].append(n)
    for a,b,normals in edges.values():
        upper=[n for n in normals if n.z>.73]
        side=[n for n in normals if -.12<n.z<.68]
        if not upper or not side:continue
        n=(upper[0]+side[0]).normalized()
        count=int((b-a).length/.11)
        for i in range(count):
            if rng.random()<.14:continue
            yield a.lerp(b,(i+rng.uniform(.12,.9))/count),n


def make_sprays(obj,surfaces,mat,kind,source):
    seed=int.from_bytes(hashlib.sha256(obj.name.encode()).digest()[:4],'big')
    rng=random.Random(seed)
    total=sum(row[-1] for row in surfaces)
    if total<=0:
        return
    # The narrow clippings should soften a trimmed edge by centimetres, never
    # form a new bush in the adjoining footway. Denser detail on the four planters.
    density=min(13 if kind in ('entrance','planter') else 5,410/total)
    verts=[]; faces=[]; texcoords=[]
    origin=obj.matrix_world.translation
    samples=list(trim_ridge_samples(surfaces,rng))
    for a,b,c,n,area in surfaces:
        qty=area*density
        count=int(qty)+(rng.random()<qty%1)
        for _ in range(count):
            s=math.sqrt(rng.random()); t=rng.random()
            center=a*(1-s)+b*(s*(1-t))+c*(s*t)
            samples.append((center,n))
    for center,n in samples:
        angle=rng.random()*math.tau
        # Growth follows the outside of the trimmed canopy, slightly upward.
        away=n*.46+Vector((math.cos(angle)*.18,math.sin(angle)*.18,.71))
        away.normalize()
        span=Vector((math.cos(angle),math.sin(angle),rng.uniform(-.19,.19)))
        span-=away*span.dot(away)
        if span.length<.01:
            span=away.cross(Vector((0,1,0)))
        span.normalize()
        height=rng.uniform(.073,.135)
        width=height*rng.uniform(.98,1.60)
        bottom=center-away*height*.44+n*.01
        corners=(bottom-span*width*.5,bottom+span*width*.5,
                 bottom+span*width*.48+away*height,bottom-span*width*.48+away*height)
        i0=len(verts)
        verts.extend(tuple(p-origin) for p in corners)
        faces.append((i0,i0+1,i0+2,i0+3))
        cell=rng.randrange(4)
        u,v=(cell%2)*.5,(cell//2)*.5
        left,right=(u+.004,u+.496) if rng.random()<.5 else (u+.496,u+.004)
        texcoords.extend(((left,v+.008),(right,v+.008),(right,v+.492),(left,v+.492)))
    if not faces:
        return
    key=hashlib.sha1(obj.name.encode()).hexdigest()[:5]
    mesh=bpy.data.meshes.new('전정 관목 잎끝 '+key)
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(mat)
    mesh.update()
    uv=mesh.uv_layers.new(name='UVMap')
    uv.data.foreach_set('uv',[c for pair in texcoords for c in pair])
    detail=bpy.data.objects.new('전정 관목 · 새순 '+key,mesh)
    obj.users_collection[0].objects.link(detail)
    detail.parent=obj.parent
    detail.location=obj.parent.matrix_world.inverted()@origin if obj.parent else origin
    detail['부위']=obj.get('부위',obj.name)
    detail['component_role']='vegetation_detail'
    detail['외관 근거']=source
    detail['해석']='사진에 보이는 전정면과 잔가지의 질감 표현. 수종과 잎의 개별 배치 미확인.'


def apply(scene,roots):
    """Apply once, after legacy courtyard and campus geometry are registered."""
    bpy.context.view_layer.update()
    base=greenery_material('관목 · 조밀한 잎 표면','hedge_broadleaf.jpg')
    tips=greenery_material('관목 · 전정면의 새순','hedge_shoots.png',True)
    for key in ('HQ','SITE','LAND'):
        root=roots.get(key)
        if root is None:
            continue
        for obj in list(root.children_recursive):
            if obj.type!='MESH' or obj.get('관목 질감') or obj.get('component_role')=='vegetation_detail':
                continue
            indices,source,kind=eligible(obj,key)
            if not indices:
                continue
            positions=surface_coordinates(obj,indices,base)
            surfaces=sampled_surfaces(obj,indices,positions)
            make_sprays(obj,surfaces,tips,kind,source)
            obj['관목 질감']='관목의 기존 화단 외곽을 따라 전정면과 작은 잎을 표현했습니다.'
            obj['수형 근거']=source
            obj['질감 원본']=PHOTO_PLANTERS+' · 4, 5, 16번 사진의 화단 잎과 윗면 경계. 사진의 그림자와 가을 색조는 보정.'
    bpy.context.view_layer.update()
