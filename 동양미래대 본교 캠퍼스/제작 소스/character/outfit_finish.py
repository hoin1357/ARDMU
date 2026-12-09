"""Fine, tileable clothing finishes for the Donggrae material study.

Colour and broad surface response follow the supplied pose. Thread structure
is an appearance approximation for close-ups, not an identified textile.
"""
from pathlib import Path
import math
import struct
import tempfile
import zlib

import bpy
import numpy as np


def packed_image(name, pixels, linear=False):
    """A native packed PNG is also directly embeddable by Blender's GLB writer."""
    array=np.asarray(np.clip(pixels,0,255),dtype=np.uint8)
    if array.ndim==2:
        array=np.repeat(array[:,:,None],3,axis=2)
    h,w=array.shape[:2]
    def chunk(label,data):
        return struct.pack('>I',len(data))+label+data+struct.pack('>I',zlib.crc32(label+data))
    rows=b''.join(b'\0'+row.tobytes() for row in array)
    blob=(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',w,h,8,2,0,0,0))+
          chunk(b'IDAT',zlib.compress(rows,8))+chunk(b'IEND',b''))
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/(name+'.png')
        path.write_bytes(blob)
        image=bpy.data.images.load(str(path),check_existing=False)
        image.name=name
        if linear:
            image.colorspace_settings.name='Non-Color'
        image.pack()
    return image


def textile(kind):
    cycle=(np.arange(256,dtype=float)+.5)/256*np.pi*2
    x,y=np.meshgrid(cycle,cycle)
    # Integer periods preserve both texture seams and mip-map averages.
    if kind=='shirt':
        loop=18*x+1.5*np.sin(14*y)+.15*np.sin(2*y)
        relief=.42*np.cos(loop)+.25*np.cos(14*y)*np.cos(18*x)+.18*np.cos(28*y)
    elif kind=='rib':
        relief=.59*np.cos(19*x+.21*np.sin(22*y))+.18*np.cos(38*x)+.18*np.sin(22*y)*np.cos(19*x)
    else:
        relief=.44*np.cos(24*x-19*y+.13*np.sin(4*y))+.23*np.cos(24*x)*np.cos(19*y)
    fleck=.26*np.cos(51*x+47*y)+.23*np.cos(49*x-37*y)
    mottling=.42*np.sin(3*x+2*y)+.33*np.cos(x-3*y)+.19*np.sin(5*x-y)
    height=relief+.12*fleck
    grad_x=(np.roll(height,-1,1)-np.roll(height,1,1))*.76
    grad_y=(np.roll(height,-1,0)-np.roll(height,1,0))*.76
    normal=np.dstack((-grad_x,grad_y,np.ones_like(grad_x)))
    normal/=np.linalg.norm(normal,axis=-1,keepdims=True)
    return relief,mottling,127.5*(normal+1)


def uv_rings(obj,period):
    data=obj.data
    levels={}
    for vert in data.vertices:
        levels.setdefault(round(vert.co.z,6),[]).append(vert.co)
    rings={}
    for z,points in levels.items():
        xs=[p.x for p in points]
        ys=[p.y for p in points]
        a,b=(max(xs)-min(xs))*.5,(max(ys)-min(ys))*.5
        rings[z]=((max(xs)+min(xs))*.5,(max(ys)+min(ys))*.5,a,b)
    a=max(q[2] for q in rings.values())
    b=max(q[3] for q in rings.values())
    circumference=math.pi*(3*(a+b)-math.sqrt((3*a+b)*(a+3*b)))
    repeats=max(1,round(circumference/period))
    uv=data.uv_layers.new(name='옷감 결')
    for poly in data.polygons:
        coords=[data.vertices[data.loops[i].vertex_index].co for i in poly.loop_indices]
        if max(v.z for v in coords)-min(v.z for v in coords)<.000001:
            values=[(v.x/period,v.y/period) for v in coords]
        else:
            angles=[]
            for p in coords:
                cx,cy,rx,ry=rings[round(p.z,6)]
                angles.append((math.atan2((p.y-cy)/max(ry,1e-6),(p.x-cx)/max(rx,1e-6))/
                               (2*math.pi))%1 if rx>1e-6 else None)
            regular=[a for a in angles if a is not None]
            if max(regular)-min(regular)>.5:
                angles=[u+1 if u is not None and u<.5 else u for u in angles]
            mean=sum(a for a in angles if a is not None)/len(regular)
            values=[((mean if u is None else u)*repeats,p.z/period) for u,p in zip(angles,coords)]
        for loop,value in zip(poly.loop_indices,values):
            uv.data[loop].uv=value


def finish_cloth(mat,kind,nominal,rough,rough_variation):
    tree=mat.node_tree
    bsdf=tree.nodes['Principled BSDF']
    relief,mottling,normals=textile(kind)
    tint=np.array(nominal)[None,None,:]
    modulation=1+(.019*relief+.010*mottling)
    def sampler(suffix,values,linear,x,y):
        node=tree.nodes.new('ShaderNodeTexImage')
        node.image=packed_image('동그래 '+mat.name+' '+suffix,values,linear)
        node.label=suffix
        node.location=(x,y)
        return node
    colour=sampler('바탕결',tint*modulation[:,:,None],False,-520,310)
    bump=sampler('직물 요철',normals,True,-520,-290)
    # GLB can read this roughness + metallic channel packing without rebaking.
    roughness=np.clip(rough+rough_variation*relief+.014*mottling,0,1)
    orm=np.dstack((np.ones_like(relief),roughness,np.zeros_like(relief)))*255
    data=sampler('표면 반사',orm,True,-520,0)
    channels=tree.nodes.new('ShaderNodeSeparateColor')
    channels.location=(-230,10)
    norm=tree.nodes.new('ShaderNodeNormalMap')
    norm.location=(-230,-240)
    norm.inputs['Strength'].default_value=.32 if kind=='rib' else .25
    tree.links.new(colour.outputs['Color'],bsdf.inputs['Base Color'])
    tree.links.new(data.outputs['Color'],channels.inputs[0])
    tree.links.new(channels.outputs['Green'],bsdf.inputs['Roughness'])
    tree.links.new(channels.outputs['Blue'],bsdf.inputs['Metallic'])
    tree.links.new(bump.outputs['Color'],norm.inputs['Color'])
    tree.links.new(norm.outputs['Normal'],bsdf.inputs['Normal'])
    bsdf.inputs['Sheen Weight'].default_value=.10 if kind=='pants' else .14
    bsdf.inputs['Sheen Roughness'].default_value=.79
    bsdf.inputs['Specular IOR Level'].default_value=.20
    mat['표현']='참고 그림의 넓은 색면과 부드러운 반사를 유지하는 미세 반복 결. 실제 원단 종류와 실 간격은 모름.'


def apply(character):
    fabrics={'상의':('shirt',(229,226,236),.78,.06,.043),
             '옷단':('rib',(203,201,215),.76,.055,.042),
             '청남색':('pants',(48,70,109),.84,.047,.053)}
    for name,(kind,base,rough,var,period) in fabrics.items():
        material=bpy.data.materials[name]
        finish_cloth(material,kind,base,rough,var)
        for ob in character.objects:
            if ob.type=='MESH' and any(slot.material==material for slot in ob.material_slots):
                uv_rings(ob,period)
    for mat in bpy.data.materials:
        prefix=mat.name.split(' · ')[0]
        optical={'하늘색':(.62,.23),'흰자':(.46,.23),'눈동자':(.49,.15),
                 '입술':(.48,.28),'입술 골':(.56,.21),'워드마크':(.69,.21)}
        if prefix in optical:
            bsdf=mat.node_tree.nodes['Principled BSDF']
            rough,spec=optical[prefix]
            bsdf.inputs['Roughness'].default_value=rough
            bsdf.inputs['Specular IOR Level'].default_value=spec
