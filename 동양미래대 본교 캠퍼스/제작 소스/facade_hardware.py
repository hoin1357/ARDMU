"""Apply photo-matched metallic finishes to registered exterior hardware.

Keeps the existing per-hall palette, measured geometry, and separate glazing.
Only confirmed metal is eligible. The soffit has its own mapped panel layout.
"""
from collections import Counter
from pathlib import Path
import json
import math

import bpy
import bmesh

ASSETS=Path(__file__).with_name('hardware_assets')
PHOTO='https://www.dongyang.ac.kr/sites/dmu/images/sub/'
VIDEO='https://www.youtube.com/watch?v=Mqz-5McRxAs&t=122s'
SOURCES={'HQ':VIDEO,'LIB':PHOTO+'campus2-2.jpg','LINK':PHOTO+'campus1-1.jpg',
         **{'H'+str(k):PHOTO+'campus'+str(k+1)+'-1.jpg' for k in range(2,9)}}
FRAME=('금속틀','금속살','은색 살','은회색 살','은색 세로살','은색 가로살','프레임',
       '세로틀','가로틀','문틀','창틀','창살','세로살','가로살','가운뎃살','상인방','보조살',
       '루버','차양 수평 날','금속 차양','금속 마감','금속 기둥','금속 옆면','손잡','손스침',
       '난간살','난간 세로','수평 난간','차양 가로살','물끊기','수직 금속','창의 분할')
HUMAN_SCALE=('손잡','손스침','금속 프레임','현관 세로틀','문 위 금속','현관 가로틀','출입동 정면 · 가로틀',
             '출입동 정면 · 세로틀','근거 사진의 현관 수직','현관 오른쪽 문틀')

def category(hall,label,mat):
    name=mat.name
    if mat.get('campus_glass') or mat.get('campus_hardware'):
        return None
    if mat.get('surface_family')=='soffit_satin' or 'soffit' in name:
        return None
    if any(word in label+' '+name for word in ('미확인','모름','밑면','지붕 이음','수직 이음','줄눈')):
        return None
    if '은회색 알루미늄' in name:
        return 'polished' if any(x in label for x in ('손잡','문짝')) else 'aluminium'
    if '청동빛 문틀' in name:
        return 'bronze'
    if '진회색 창틀' in name:
        return 'powder'
    if any(x in name for x in ('가장자리 금속캡','차양 금속')):
        return 'satin'
    # Recognise component labels only after glass/stone/panels were assigned.
    if hall in ('HQ','LIB','LINK') or not ('캠퍼스 외장' in name or 'coated_metal' in name):
        return None
    if any(word in label for word in ('돌 인방','벽돌','석재','하부 패널','주황 패널','회색 패널','창의 어두운 면')):
        return None
    if hall=='H5' and '현관 차양' in label:
        return 'canopy_blue'
    if hall=='H8' and '운동장 위 금속 차양' in label:
        return 'satin'
    if any(word in label for word in ('난간','손스침','손잡')):
        return 'polished' if '받침' not in label else None
    if any(word in label for word in FRAME):
        brightness=max(mat.diffuse_color[:3])
        if '기둥' in label or '마감' in label or '차양' in label:
            return 'satin'
        return 'powder' if brightness<.20 else 'aluminium'
    return None

def texture(material, kind, channel):
    filename=f'{kind}_{channel}.png'
    image=bpy.data.images.get(filename)
    if image is None:
        image=bpy.data.images.load(str(ASSETS/filename))
        image.name=filename
        image.colorspace_settings.name='sRGB' if channel=='tone' else 'Non-Color'
        image.pack()
        image.filepath='//hardware_assets/'+filename
    node=material.node_tree.nodes.new('ShaderNodeTexImage')
    node.image=image
    node.interpolation='Linear'
    return node.outputs['Color']

def linear(c):
    return ((c+.055)/1.055)**2.4 if c>.04045 else c/12.92

def make_material(kind, original):
    tint=tuple(float(x) for x in original.diffuse_color[:3])
    token=''.join(f'{round(max(0,c)**(1/2.2)*255):02x}' for c in tint)
    name='외장 금속 · '+kind+' · '+token
    mat=bpy.data.materials.get(name)
    if mat:
        return mat
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    mat.diffuse_color=(*tint,1)
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    p=nodes.get('Principled BSDF')
    mix=nodes.new('ShaderNodeMix')
    mix.data_type='RGBA'
    mix.blend_type='MULTIPLY'
    mix.inputs[0].default_value=1.
    mix.inputs[7].default_value=tuple(min(1,c/linear(238/255)) for c in tint)+(1,)
    link(texture(mat,kind,'tone'),mix.inputs[6])
    link(mix.outputs[2],p.inputs['Base Color'])
    normal=nodes.new('ShaderNodeNormalMap')
    normal.inputs['Strength'].default_value=.48 if kind in ('powder','polished') else .66
    link(texture(mat,kind,'normal'),normal.inputs['Color'])
    link(normal.outputs['Normal'],p.inputs['Normal'])
    orm=nodes.new('ShaderNodeSeparateColor')
    link(texture(mat,kind,'orm'),orm.inputs['Color'])
    link(orm.outputs['Blue'],p.inputs['Metallic'])
    link(orm.outputs['Green'],p.inputs['Roughness'])
    p.inputs['IOR'].default_value=1.50
    if kind in ('powder','bronze'):
        p.inputs['Coat Weight'].default_value=.18 if kind=='powder' else .12
        p.inputs['Coat Roughness'].default_value=.32
    mat['campus_hardware']=kind
    mat['질감 근거']=PHOTO+('campus6-1.jpg' if kind in ('powder','canopy_blue') else 'campus9-1.jpg')
    mat['촬영 근거']='학교 사진에서 판면의 저주파 조명·그림자를 제거해 완만한 표면 농담을 추출. 금속 조성·광택·판재 크기 미실측.'
    return mat

def project(obj, slots, label):
    mesh=obj.data
    uv=mesh.uv_layers.active or mesh.uv_layers.new(name='창틀과 차양 실척')
    world=obj.matrix_world
    normals=world.to_3x3().inverted_safe().transposed()
    for face in mesh.polygons:
        kind=slots.get(face.material_index)
        if not kind:
            continue
        n=(normals@face.normal).normalized()
        length=math.hypot(n.x,n.y)
        horizontal=abs(n.z)>.76
        a,b=(-n.y/length,n.x/length) if length>.0001 else (1.,0.)
        if (a if abs(a)>=abs(b) else b)<0:
            a,b=-a,-b
        vertical=not horizontal and any(word in label for word in ('세로','좌우','수직','기둥','손잡이'))
        span_x,span_y=(.86,.34) if kind.startswith('canopy') or kind=='satin' else (.45,.18)
        for loop in face.loop_indices:
            v=world@mesh.vertices[mesh.loops[loop].vertex_index].co
            x,y=(v.x,v.y) if horizontal else (v.x*a+v.y*b,v.z)
            if vertical:
                x,y=y,x
            uv.data[loop].uv=(x/span_x,y/span_y)

def soften(obj):
    """Small edge breaks only on physically solid, separate close-range pieces."""
    mesh=obj.data
    if not (5<=len(mesh.polygons)<=220):
        return False
    bm=bmesh.new()
    try:
        bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
        bm.normal_update()
        edges=[e for e in bm.edges if e.is_manifold and e.is_convex and e.calc_face_angle(0)>.84]
        if not edges:
            return False
        narrow=min(e.calc_length() for e in edges)
        if narrow<.003:
            return False
        bmesh.ops.bevel(bm,geom=edges,offset=min(.0035,narrow*.12),segments=2,
                        profile=.5,affect='EDGES',clamp_overlap=True)
        bm.to_mesh(mesh)
        mesh.update()
        return True
    finally:
        bm.free()

def apply(scene,roots):
    counts=Counter()
    halls=Counter()
    for hall,source in SOURCES.items():
        for obj in roots[hall].children_recursive:
            if obj.type!='MESH':
                continue
            label=obj.get('부위',obj.name)
            slots={i:v for i,s in enumerate(obj.material_slots) if s.material and (v:=category(hall,label,s.material))}
            if not slots:
                continue
            if obj.data.users>1:
                obj.data=obj.data.copy()
            if len(slots)==len(obj.material_slots) and any(word in label for word in HUMAN_SCALE):
                counts['rounded_components']+=int(soften(obj))
            project(obj,slots,label)
            for idx,kind in slots.items():
                obj.data.materials[idx]=make_material(kind,obj.data.materials[idx])
                counts[kind]+=1
                halls[hall]+=1
            obj['금속 대조 사진']=source
    scene['창틀·차양 마감']=json.dumps(dict(halls),ensure_ascii=False)
    print('Facade hardware',dict(counts),dict(halls),flush=True)
    return dict(counts)
