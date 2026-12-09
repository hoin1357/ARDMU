"""Retain the front-camera silhouette of hall 7's pruned entrance tree."""
import json
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector
from facade_7 import Front, FRONT_PHOTO

ASSETS = Path(__file__).with_name('v7_h7_assets')
VIDEO = 'https://www.youtube.com/watch?v=ZsyazdveeJI&t=2s'


def plant_material():
    name = '7호관 현관 · 실제 전정목 잎의 앞면과 둘레'
    mat = bpy.data.materials.get(name)
    if mat and mat.get('수관 사진 판본')==72:
        return mat
    mat = bpy.data.materials.new(name)
    mat['수관 사진 판본']=72
    mat.use_nodes = True
    nt = mat.node_tree
    shader = nt.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .91
    shader.inputs['Specular IOR Level'].default_value = .16
    for filename, normal in [('h7-clipped-crowns.jpg', False), ('h7-clipped-crowns-normal.png', True)]:
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(str(ASSETS / filename), check_existing=False)
        if normal:
            tex.image.colorspace_settings.name = 'Non-Color'
        tex.image.pack()
        tex.image.filepath = '//v7_h7_assets/' + filename
        if normal:
            bump = nt.nodes.new('ShaderNodeNormalMap')
            bump.inputs['Strength'].default_value = .64
            nt.links.new(tex.outputs['Color'], bump.inputs['Color'])
            nt.links.new(bump.outputs['Normal'], shader.inputs['Normal'])
        else:
            nt.links.new(tex.outputs['Color'], shader.inputs['Base Color'])
    mat['근거'] = FRONT_PHOTO
    return mat


def mesh_object(root, label, verts, faces, mat, uv=None):
    frame = Front(None)
    origin = Vector(frame.point(3.6, 0, 1.32))
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata([Vector(v)-origin for v in verts], [], faces)
    mesh.materials.append(mat)
    if uv is not None:
        layer = mesh.uv_layers.new(name='사진 둘레 UV')
        layer.data.foreach_set('uv',[v for pair in uv for v in pair])
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.update()
    ob = bpy.data.objects.new('7호관 · ' + label, mesh)
    root.users_collection[0].objects.link(ob)
    ob.parent = root
    ob.location = root.matrix_world.inverted() @ origin
    ob['부위'] = label
    ob['campus_part'] = 'facade_detail'
    ob['component_role'] = 'facade_detail'
    ob['근거'] = FRONT_PHOTO
    return ob


def crown_mesh(root, profiles, low):
    frame = Front(None)
    verts, faces, uv = [], [], []
    pscale = 3.28 / 287.
    steps = 44
    for i, item in enumerate(profiles['lobes']):
        if item['bed'] != low:
            continue
        slot = profiles['slot']
        def tex(a, v):
            tx = i % profiles['ncol'] + (2+a*(slot-5))/(slot-1)
            ty = i // profiles['ncol'] + (2+v*(slot-5))/(slot-1)
            return (tx / profiles['ncol'], 1-ty/profiles['nrow'])

        profile = item['rows']
        rows = []
        for top, bottom in zip(profile,profile[1:]):
            rows.append(top)
            if bottom[0]-top[0]>8:
                rows.append([(a+b)*.5 for a,b in zip(top,bottom)])
        rows.append(profile[-1])
        first = len(verts)
        vs = []
        for row, (y,left,right) in enumerate(rows):
            v = (y-rows[0][0])/(rows[-1][0]-rows[0][0])
            vs.append(v)
            rx=(right-left)*.5
            center=(right+left)*.5
            depth=item['depth']*(.10+.90*max(0,sin(pi*v))**.54)
            for k in range(steps):
                a=(k/steps-.5)*2*pi
                # Millimetre/centimetre variation preserves the measured profile.
                variation=(.008*sin(11*a+i*2.1+v*19)+.006*cos(7*a-i+v*11))*(sin(pi*v)**.7)
                rough_edge=(.65*sin(9*a+i+v*17)+.7*cos(13*a-i+v*7))
                x=455+center+(rx+rough_edge)*sin(a)
                z=.110+(805-398-y)*.011
                z+=variation*.45
                u=(x-288.5)*pscale
                d=item['center']+(depth+variation)*cos(a)
                verts.append(frame.point(u,z,d))
        for row in range(len(rows)-1):
            for k in range(steps):
                a=first+row*steps+k
                b=first+row*steps+(k+1)%steps
                faces.append((a,a+steps,b+steps,b))
                uv.extend((tex(k/steps,vs[row]),tex(k/steps,vs[row+1]),tex((k+1)/steps,vs[row+1]),tex((k+1)/steps,vs[row])))
        for row,v,reverse in [(0,0,False),(len(rows)-1,1,True)]:
            ring=[first+row*steps+k for k in range(steps)]
            ring_uv=[tex(k/steps,v) for k in range(steps)]
            if reverse:
                ring.reverse()
                ring_uv.reverse()
            faces.append(ring)
            uv.extend(ring_uv)
    label = '현관 화단의 낮은 잎 덩이' if low else '현관 전정목 · 층별로 나뉘는 수관'
    ob = mesh_object(root,label,verts,faces,plant_material(),uv)
    ob['자료 판독'] = '공식 정면 사진에서 각각 드러나는 잎 덩이 외곽, 빈 공간, 색과 질감.'
    ob['미확인'] = '사진 밖 반대쪽과 개별 잎은 미확인. 둘레는 기존 수목 범위 안의 표현.'
    return ob


def fringe(root, profiles):
    name='7호관 현관 · 전정목에서 드러난 작은 잎끝'
    mat=bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes=True
    nt=mat.node_tree
    shader=nt.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.95
    shader.inputs['Specular IOR Level'].default_value=.12
    tex=nt.nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(ASSETS/'h7-crown-tips.png'),check_existing=True)
    tex.image.pack()
    tex.image.filepath='//v7_h7_assets/h7-crown-tips.png'
    nt.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    nt.links.new(tex.outputs['Alpha'],shader.inputs['Alpha'])
    mat.use_backface_culling=False
    frame=Front(None)
    verts,faces,uv=[],[],[]
    rng=Random(1407)
    for i,item in enumerate(profiles['lobes']):
        rows=item['rows']
        count=round(max(r-l for y,l,r in rows)*1.35)
        for j in range(count):
            v=rng.uniform(.04,.95)
            y=rows[0][0]+(rows[-1][0]-rows[0][0])*v
            k=next(n for n in range(len(rows)-1) if rows[n+1][0]>=y)
            f=(y-rows[k][0])/(rows[k+1][0]-rows[k][0])
            l=rows[k][1]*(1-f)+rows[k+1][1]*f
            r=rows[k][2]*(1-f)+rows[k+1][2]*f
            a=rng.uniform(-pi,pi)
            rx=(r-l)*.5*3.28/287.
            x=(455+(l+r)*.5-288.5)*3.28/287.+rx*sin(a)
            z=.110+(805-398-y)*.011
            d=item['center']+item['depth']*(.1+.9*sin(pi*v)**.54)*cos(a)
            loc=Vector(frame.point(x,z,d))
            side=Vector((*frame.axis,0))*cos(a)-Vector((*frame.normal,0))*sin(a)
            radial=Vector((*frame.normal,0))*cos(a)+Vector((*frame.axis,0))*sin(a)
            vertical=(Vector((0,0,.65))+radial*cos(v*pi)*.36+side*rng.uniform(-.20,.20)).normalized()
            # The photographed shoots sit flush in the clipped volume, their
            # irregular ends project a few centimetres, never a full leaf card.
            loc+=radial*.004-vertical*.025
            w=rng.uniform(.052,.085); h=rng.uniform(.070,.10)
            start=len(verts)
            verts.extend((loc-side*w,loc+side*w,loc+side*w+vertical*h,loc-side*w+vertical*h))
            faces.append((start,start+1,start+2,start+3))
            cell=rng.randrange(4)
            uv.extend(((0,1-(cell+1)/4),(1,1-(cell+1)/4),(1,1-cell/4),(0,1-cell/4)))
    ob=mesh_object(root,'전정목 표면의 짧은 잎끝',verts,faces,mat,uv)
    ob['미확인']='개별 잎의 방향은 미확인. 실제 정면 사진에서 채취한 잎끝 질감.'


def stem_mesh(root):
    frame=Front(None)
    label='전정목 목질부 · 사진에서 드러난 몸통'
    mat=bpy.data.materials.new('7호관 현관 · 전정목 껍질')
    mat.diffuse_color=(.12,.079,.053,1)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=mat.diffuse_color
    shader.inputs['Roughness'].default_value=.94
    mat['tree_bark_family']='pine'
    # The only substantial visible stem lies at crop x=150~166 at y≈247~293.
    # The lower and upper ends enter opaque foliage. Keep its front profile
    # connected within that mass without inventing a fan of visible back limbs.
    section=[(409,145,172),(388,146,171),(363,147,167),(318,152,170),(292,151,167),(282,150,167),
             (267,151,166),(249,150,165),(239,151,166),(217,148,161),(194,146,157),
             (173,144,153),(153,146,152)]
    verts,faces,uv=[],[],[]
    sides=12
    def ring_uv(angle,z):
        return angle/(2*pi),z*.8
    for j,(y,l,r) in enumerate(section):
        z=.11+(805-398-y)*.011
        rad=(r-l)*.5*3.28/287.
        for k in range(sides):
            a=2*pi*k/sides
            uneven=1+.064*sin(3*a+.3)+.038*sin(5*a-.16*j)
            u=((455+(l+r)*.5)-288.5)*3.28/287.+rad*uneven*sin(a)
            verts.append(frame.point(u,z,1.15+rad*uneven*cos(a)))
        if j:
            for k in range(sides):
                a=(j-1)*sides+k; b=(j-1)*sides+(k+1)%sides
                faces.append((a,b,b+sides,a+sides))
                z0=.11+(805-398-section[j-1][0])*.011
                uv.extend((ring_uv(2*pi*k/sides,z0),ring_uv(2*pi*(k+1)/sides,z0),
                           ring_uv(2*pi*(k+1)/sides,z),ring_uv(2*pi*k/sides,z)))
    # Woody lengths visible through the two foreward gaps, traced to where
    # foliage occludes them. Keep the rear branches unspecified.
    for branch in (
            ((156,265,.05),(136,263,.036),(117,258,.024),(99,254,.012)),
            ((155,330,.051),(160,329,.042),(186,315,.024),(196,312,.012)),
            ((156,377,.042),(143,372,.028),(127,359,.019),(116,348,.011))):
        start=len(verts)
        for j,(x,y,rad) in enumerate(branch):
            neighbor=branch[j+1] if j<len(branch)-1 else branch[j-1]
            dx,dy=neighbor[0]-x,neighbor[1]-y
            if j==len(branch)-1: dx,dy=-dx,-dy
            normal=Vector((dy,dx)).normalized()
            for k in range(8):
                a=2*pi*k/8
                u=(455+x-288.5)*3.28/287.+normal.x*rad*cos(a)
                z=.110+(805-398-y)*.011+normal.y*rad*cos(a)
                verts.append(frame.point(u,z,1.15+rad*sin(a)))
            if j:
                for k in range(8):
                    a0=start+(j-1)*8+k
                    b0=start+(j-1)*8+(k+1)%8
                    faces.append((a0,a0+8,b0+8,b0))
                    uv.extend(((k/8,(j-1)/4),(k/8,j/4),((k+1)/8,j/4),((k+1)/8,(j-1)/4)))
    ob=mesh_object(root,label,verts,faces,mat,uv)
    ob['미확인']='가지 뒤쪽 분기와 수종. 수피 재질은 보이는 몸통 표면 표현.'
    return ob


def rock_relief(root):
    # A single forward face was visible as a blank sliver from beside the
    # bed. Keep its genuine silhouette, give just the visible face a shallow
    # convex relief, preserve the original mapped rock. Its back is unknown.
    frame=Front(None)
    toward=Vector((*frame.normal,0))
    for ob in list(root.children_recursive):
        if ob.get('부위') != '화단의 사진에서 보이는 세 자연석 앞면':
            continue
        if ob.get('자연석 앞면 부조') or ob.data.name.startswith('화단석 ·'):
            continue
        old=ob.data
        vertices=[]; faces=[]; uvs=[]
        olduv=old.uv_layers.active
        for p in old.polygons:
            ring=[old.vertices[j].co.copy() for j in p.vertices]
            t=[olduv.data[j].uv.copy() for j in p.loop_indices]
            eye=sum(ring,Vector())/len(ring)
            avg=sum(t,Vector((0,0)))/len(t)
            furthest=max((q-eye).length for q in ring)
            n=len(ring); base=len(vertices)
            vertices.extend(ring)
            for pt in ring:
                vertices.append(eye.lerp(pt,.57)+toward*furthest*.13)
            vertices.append(eye+toward*furthest*.23)
            for j in range(n):
                k=(j+1)%n
                faces.extend(((base+j,base+k,base+n+k,base+n+j),(base+n+j,base+n+k,base+2*n)))
                uvs.extend((t[j],t[k],avg.lerp(t[k],.57),avg.lerp(t[j],.57),
                            avg.lerp(t[j],.57),avg.lerp(t[k],.57),avg))
        mesh=bpy.data.meshes.new('화단석 · 사진 윤곽의 얕은 앞면')
        mesh.from_pydata(vertices,[],faces)
        for m in old.materials: mesh.materials.append(m)
        for poly in mesh.polygons: poly.use_smooth=True
        uv=mesh.uv_layers.new(name='정면에서 확인된 무늬')
        uv.data.foreach_set('uv',[float(x) for pair in uvs for x in pair])
        mesh.update()
        ob.data=mesh
        ob['자연석 앞면 부조']=1
        ob['미확인']='돌 뒷면과 깊이. 보이는 쪽만 얕은 부조로 표현.'
        if old.users==0: bpy.data.meshes.remove(old)


def apply(roots):
    root=roots['H7']
    key='7호관 사진 전정목 버전'
    if root.get(key)==72:
        return
    old={'현관 옆 전정한 수목 · 사진 윤곽','현관 옆 수목 줄기','다듬은 나무 아래 사진에 드러난 낮은 식재','현관 전정목 · 층별로 나뉘는 수관','현관 화단의 낮은 잎 덩이','전정목 목질부 · 사진에서 드러난 몸통','전정목 표면의 짧은 잎끝'}
    for ob in list(root.children_recursive):
        if ob.get('부위') in old:
            previous=ob.data
            bpy.data.objects.remove(ob,do_unlink=True)
            if previous.users==0: bpy.data.meshes.remove(previous)
    with (ASSETS/'h7-crown-profiles.json').open(encoding='utf8') as f:
        profiles=json.load(f)
    for low in (False,True):
        crown_mesh(root,profiles,low)
    fringe(root,profiles)
    stem_mesh(root)
    rock_relief(root)
    root[key]=72
    root['전정목과 화단 미확인']='화단 뒤쪽, 줄기의 숨은 분기, 돌 뒷면과 깊이, 수종·실측치.'
    bpy.context.view_layer.update()
