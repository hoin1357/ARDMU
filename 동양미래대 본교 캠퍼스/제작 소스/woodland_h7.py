"""Clipped crown outlines measured in the university's photograph of hall 7."""
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

ASSETS = Path(__file__).resolve().parent/'tree_assets'
PHOTO = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus8-1.jpg'


def material(title, filename, cutout=False):
    result=bpy.data.materials.get(title)
    if result:
        return result
    result=bpy.data.materials.new(title)
    result.use_nodes=True
    nodes=result.node_tree.nodes
    links=result.node_tree.links
    shader=nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.85
    shader.inputs['Specular IOR Level'].default_value=.23
    tex=nodes.new('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(ASSETS/filename),check_existing=True)
    tex.image.pack()
    links.new(tex.outputs['Color'],shader.inputs['Base Color'])
    if cutout:
        tex.extension='EXTEND'
        clip=nodes.new('ShaderNodeMath')
        clip.operation='GREATER_THAN'
        clip.inputs[1].default_value=.42
        links.new(tex.outputs['Alpha'],clip.inputs[0])
        links.new(clip.outputs[0],shader.inputs['Alpha'])
        result.use_backface_culling=False
    return result


def apply(scene,root):
    obj=next((o for o in root.children_recursive if o.get('부위')=='현관 옆 전정한 수목 · 사진 윤곽'),None)
    if not obj or obj.get('현관 수목 사진 버전')==3:
        return
    axis=Vector((-.99,35.63,0)).normalized()
    outward=Vector((axis.y,-axis.x,0))
    old=obj.data
    positions=[obj.matrix_world@v.co for v in old.vertices]
    horiz=[p.dot(axis) for p in positions]
    depths=[p.dot(outward) for p in positions]
    left,right=min(horiz),max(horiz)
    waist=(max(depths)+min(depths))*.5
    radius=(max(depths)-min(depths))*.5
    low,high=min(p.z for p in positions),max(p.z for p in positions)
    with np.load(ASSETS/'woodland_h7_profile.npz') as data:
        coverage=data['coverage']
        depth=data['depth']
        width,height,step=(int(data[key]) for key in ('width','height','step'))
    ys,xs=np.where(coverage>.35)
    xmin,xmax=max(0,xs.min()-1),min(coverage.shape[1]-1,xs.max()+1)
    ymin,ymax=max(0,ys.min()-1),min(coverage.shape[0]-1,ys.max()+1)
    vertices=[]
    faces=[]
    uvs=[]
    slots=[]
    ids={}
    edge_counts={}
    normal_uv={}
    inverse=obj.matrix_world.inverted()

    def vertex(i,j,front):
        key=(i,j,front)
        if key not in ids:
            t=float((j-xmin)/(xmax-xmin))
            v=float((ymax-i)/(ymax-ymin))
            # Keep the original registered interval along the facade and towards
            # the camera. Depth on hidden crown backs is only representative.
            u=left+(right-left)*t
            z=low+(high-low)*v
            dz=(1. if front else -1.)*radius*float(depth[i,j])
            point=u*axis+(waist+dz)*outward+Vector((0.,0.,z))
            ids[key]=len(vertices)
            vertices.append(inverse@point)
            normal_uv[ids[key]]=(j*step/width,1-i*step/height)
        return ids[key]

    def face(indices,texture,uv):
        faces.append(indices)
        slots.append(texture)
        uvs.extend(uv)

    for i in range(coverage.shape[0]-1):
        for j in range(coverage.shape[1]-1):
            if coverage[i:i+2,j:j+2].max()<.36:
                continue
            corners=((i,j),(i+1,j),(i+1,j+1),(i,j+1))
            front=[vertex(y,x,True) for y,x in corners]
            back=[vertex(y,x,False) for y,x in reversed(corners)]
            face(front,0,[normal_uv[k] for k in front])
            face(back,1,[normal_uv[k] for k in back])
            for a,b in zip(corners,corners[1:]+corners[:1]):
                if (b,a) in edge_counts:
                    del edge_counts[b,a]
                else:
                    edge_counts[a,b]=1
    for a,b in edge_counts:
        fa,fb=vertex(*a,True),vertex(*b,True)
        ba,bb=vertex(*a,False),vertex(*b,False)
        face((fb,fa,ba,bb),1,[normal_uv[k] for k in (fb,fa,ba,bb)])
    mesh=bpy.data.meshes.new('7호관 실사 · 현관 수목 여러 층')
    mesh.from_pydata(vertices,[],faces)
    mesh.materials.append(material('7호관 앞 · 사진에서 읽은 수관','woodland_h7_front.png',True))
    mesh.materials.append(material('7호관 앞 · 겹친 잎 측면','woodland_h7_back.png',True))
    mesh.polygons.foreach_set('material_index',slots)
    mesh.polygons.foreach_set('use_smooth',[True]*len(faces))
    uv=mesh.uv_layers.new(name='Pruned crown UV')
    uv.data.foreach_set('uv',np.asarray(uvs,dtype='f4').ravel())
    mesh.update()
    obj.data=mesh
    if old.users==0:
        bpy.data.meshes.remove(old)
    obj['현관 수목 사진 버전']=3
    obj['근거']=PHOTO
    obj['표현']='학교 현관 사진에서 전정된 덩이의 바깥선·잎결·덩이 사이 틈 판독. 측면과 뒷면의 깊이는 기존 범위에 맞춘 표현.'
    obj['미확인']='뒤쪽 가지·정확한 잎 방향과 수종은 확인되지 않음.'
