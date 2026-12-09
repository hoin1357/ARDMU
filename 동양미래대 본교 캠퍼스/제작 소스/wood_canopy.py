"""Photo-derived canopy envelopes and leaf edges behind hall 7 and on Gyeongin-ro."""
from pathlib import Path
from math import cos, sin, tau
import json
import random
import bpy
import numpy as np
from mathutils import Vector

ASSETS=Path(__file__).resolve().parent/'tree_assets'
NAMES=('7호관 뒤 숲 · 연결된 수관','대학본부 경인로 · 연결된 수관','도서관 경인로 · 연결된 수관')
SOURCE='서울시 2025 S-Map 및 브이월드 정사사진, 경인로 대학 전경 사진. 수관 색·연속 범위만 판독.'
SPRAY='동양미래대학교 노들체전 사진 10, 왼쪽 위 수관에서 하늘과 잎 분리. https://www.dongyang.ac.kr/CrossEditor/binary/images/000047/노들체전10.jpg'


def surface_material(name, file, masked=False):
    mat=bpy.data.materials.get(name)
    if mat:return mat
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    mat.diffuse_color=(.12,.19,.075,1.)
    nodes=mat.node_tree.nodes
    links=mat.node_tree.links
    shader=nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.78 if masked else .91
    shader.inputs['Specular IOR Level'].default_value=.19
    img=nodes.new('ShaderNodeTexImage')
    img.image=bpy.data.images.load(str(ASSETS/file),check_existing=True)
    img.image.pack()
    links.new(img.outputs['Color'],shader.inputs['Base Color'])
    if masked:
        cut=nodes.new('ShaderNodeMath')
        cut.operation='GREATER_THAN'
        cut.inputs[1].default_value=.42
        links.new(img.outputs['Alpha'],cut.inputs[0])
        links.new(cut.outputs[0],shader.inputs['Alpha'])
        mat.surface_render_method='DITHERED'
        mat.use_backface_culling=False
    mat['사진']=SPRAY if masked else SOURCE
    return mat


def make_mesh(root,name,positions,faces,face_uvs,material,smooth=False):
    p=np.asarray(positions,dtype=float)
    origin=(p.min(axis=0)+p.max(axis=0))*.5
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata((p-origin).tolist(),[],faces)
    mesh.materials.append(material)
    mesh.update()
    uv=mesh.uv_layers.new(name='사진 UV')
    uv.data.foreach_set('uv',np.asarray([q for polygon in face_uvs for q in polygon],dtype='f4').ravel())
    if smooth:
        mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),dtype=bool))
    ob=bpy.data.objects.new(name,mesh)
    root.users_collection[0].objects.link(ob)
    ob.parent=root
    ob.location=root.matrix_world.inverted() @ Vector(origin)
    ob['component_role']='continuous_canopy'
    ob['근거']=SOURCE
    ob['미확인']='겹친 수목의 개수·수종·줄기 위치·정확한 높이는 모름. 잎가지 모양은 학교 사진에서 얻은 재료로 재구성.'
    return ob


def surface(idx,root,archive,bounds,leaves):
    rng=random.Random(22072+idx)
    verts=archive[f'g{idx}_v'].copy().astype(float)
    front_support=np.load(ASSETS/'woodland_front_support.npy') if idx==0 else None
    faces=[tuple(row) for row in archive[f'g{idx}_f'].tolist()]
    tones=archive[f'g{idx}_tone']
    floor=archive[f'g{idx}_base']
    edges={tuple(row) for row in archive[f'g{idx}_edges'].tolist()}
    xmin,ymin,xmax,ymax=bounds
    def photo_uv(p):
        return ((p[0]-xmin)/(xmax-xmin),(p[1]-ymin)/(ymax-ymin))
    # Place structural mass inside the leaf clusters and expose the photo
    # profile on top and at the sides. Dark patches of aerial have deeper folds.
    core=verts.copy()
    core[:,2]-=.62+.46*(1-tones)
    points=core.tolist()
    corefaces=[]
    uvs=[]
    cloud=[];cloudfaces=[];clouduvs=[]
    def shoot(mid,angle,width,length,tilt,roll):
        direction=Vector((cos(angle),sin(angle),tilt)).normalized()
        across=Vector((-sin(angle),cos(angle),0.))
        across=(across*cos(roll)+direction.cross(across)*sin(roll))*.5*width
        base=Vector(mid)-direction*(length*.34)
        centre=base+direction*(length*.54)
        end=base+direction*length-Vector((0.,0.,length*rng.uniform(.10,.30)))
        k=len(cloud)
        cloud.extend((base-across*.70,base+across*.70,centre-across,centre+across,end-across*.72,end+across*.72))
        # Alternate the left/right hand of the actual two recorded sprays.
        cell=rng.randrange(4); u=(cell%2)/2; v=(cell//2)/2
        q0,q1=(.009,.491) if rng.random()<.5 else (.491,.009)
        for j,h0,h1 in ((0,.009,.254),(2,.254,.491)):
            cloudfaces.append((k+j,k+j+1,k+j+3,k+j+2))
            clouduvs.append([(u+q0,v+h0),(u+q1,v+h0),(u+q1,v+h1),(u+q0,v+h1)])
    for f in faces:
        a,b,c=verts[list(f)]
        area=abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*.5
        t=float(np.mean(tones[list(f)]))
        centre=(a+b+c)/3.
        # The southern group in front of hall 7 is detached from the hill on
        # both aerials. A street-level viewer can stand underneath its branches.
        # A closed canopy sheet here used to create a dark sawtooth overhead.
        detached=(idx==0 and centre[0]>-148 and centre[1]<171)
        if detached:
            support=float(np.mean(front_support[list(f)]))
            if support<.34:continue
            # The unobstructed approach shown at the seventh hall entrance is
            # the constraint on underside clearance. From above, the actual
            # canopy overhangs the edge of the courtyard. Its measured altitude
            # is unavailable, so keep the visible leafy fringe in the upper crown.
            a=a.copy();b=b.copy();c=c.copy()
            a[2]+=.45;b[2]+=.45;c[2]+=.45
        thin=detached or (idx>0 and t<.56)
        if not thin:
            corefaces.append(f)
            uvs.append([photo_uv(core[i]) for i in f])
        else:
            for tier in range(1 if detached else 3):
                v,w=rng.random(),rng.random()
                if v+w>1:v,w=1-v,1-w
                m=a+v*(b-a)+w*(c-a)
                drop=(.12+tier*.57)*rng.uniform(.76,1.25)
                m[2]=max(np.mean(floor[list(f)])+.4,m[2]-drop)
                angle=rng.random()*tau
                shoot(m,angle,rng.uniform(.88,1.52),rng.uniform(1.06,1.66),
                      rng.uniform(-.64,.58),rng.uniform(-.94,1.12))
        if rng.random()<min(.97,area*(1.48 if idx==0 else 2.50)):
            v,w=rng.random(),rng.random()
            if v+w>1:v,w=1-v,1-w
            mid=a+v*(b-a)+w*(c-a)
            mid[2]-=.06+rng.random()*.15
            angle=rng.random()*tau
            for branch in range(1+int(t>.73) if detached else 2+int(t>.66)):
                bearing=angle+2.40*branch+rng.uniform(-.51,.51)
                radius=rng.uniform(.70,1.15) if idx else rng.uniform(.90,1.33)
                shoot(mid,bearing,radius*rng.uniform(.9,1.2),radius*rng.uniform(1.05,1.56),
                      rng.uniform(-.32,.80),rng.uniform(-.92,.87))
        for ia,ib,ic in ((f[0],f[1],f[2]),(f[1],f[2],f[0]),(f[2],f[0],f[1])):
            if tuple(sorted((ia,ib))) not in edges:continue
            a,b,c=verts[[ia,ib,ic]];mid=(a+b)*.5
            inward=c[:2]-mid[:2];inward/=max(.001,np.linalg.norm(inward))
            exposure=min(1.,min(a[2]-floor[ia],b[2]-floor[ib])/3.)
            start=len(points)
            rim=[]
            for i in (ia,ib):
                # Inset into the mapped green footprint at the bottom. Room
                # under roadside trees and internal gaps are deliberately open.
                vertex=core[i].copy()
                vertex[:2]+=inward*(.52+.21*tones[i])
                vertex[2]-=min(.62+.58*tones[i],max(0.,vertex[2]-floor[i])*.42)
                points.append(vertex.tolist())
                rim.append(photo_uv(vertex))
            if not thin:
                corefaces.append((ib,ia,start,start+1))
                uvs.append([photo_uv(core[ib]),photo_uv(core[ia]),*rim])
            side=float(np.arctan2(-inward[1],-inward[0]))
            length=np.linalg.norm(a-b)
            count=max(2,int(length*(2.5 if idx else 2.0)))
            for step in range(count):
                m=a+(b-a)*((step+rng.random())/count)
                m[2]-=rng.uniform(-.06,.22 if detached else 1.05)*exposure
                m[:2]+=inward*rng.uniform(.30,.70)
                angle=side+rng.uniform(-1.0,1.0)
                shoot(m,angle,rng.uniform(.75,1.37),rng.uniform(1.,1.72),
                      rng.uniform(-1.35,.18),rng.uniform(-1.0,1.0))
    base=surface_material(NAMES[idx]+' · 항공사진 잎색',f'woodland_cover_{idx}.jpg')
    make_mesh(root,NAMES[idx],points,corefaces,uvs,base,True)
    if cloudfaces:
        ob=make_mesh(root,NAMES[idx]+' · 사진 잎가지',cloud,cloudfaces,clouduvs,leaves)
        ob['근거']=SPRAY
    return len(corefaces),len(cloudfaces)


def apply(scene,roots,leaf_material):
    land=roots['LAND']
    if land.get('수림 표현 버전')==3:return
    for ob in list(land.children_recursive):
        if ('이어진 수관' in ob.name and '경인로' in ob.name) or ob.get('component_role')=='continuous_canopy':
            mesh=ob.data
            bpy.data.objects.remove(ob,do_unlink=True)
            if mesh.users==0:bpy.data.meshes.remove(mesh)
    leaves=surface_material('수림 · 실제 잎과 잔가지','woodland_sprays.png',True)
    bounds=json.loads((ASSETS/'woodland_mapping.json').read_text())
    with np.load(ASSETS/'woodland_samples.npz',allow_pickle=False) as archive:
        stats=[surface(i,land,archive,bounds[i],leaves) for i in range(len(NAMES))]
    if 'H7' in roots:
        from woodland_h7 import apply as entrance_tree
        entrance_tree(scene,roots['H7'])
    land['수림 표현 버전']=3
    print('Woodland photo surface, leaf faces',stats,flush=True)
