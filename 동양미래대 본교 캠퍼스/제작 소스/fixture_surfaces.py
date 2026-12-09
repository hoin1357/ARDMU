"""Portable glTF finishes for the outdoor furniture in the Guro campus model."""
import json
from pathlib import Path

import bpy

HERE=Path(__file__).resolve().parent/'fixture_assets'
TITLES={'black_granite':'검은 광택 석재','honed_granite':'갈색 화단 돌',
        'pale_granite':'무광 회색 돌','bronze':'동상 주물','steel':'은색 금속',
        'dark_steel':'짙은 회색 금속','blue_enamel':'청색 도장','white_paint':'백색 도장',
        'navy_pad':'남색 보호 패드','yellow_coat':'황색 기단 도장','rim_red':'농구 림 도장',
        'net_cord':'회백색 골망 끈','aged_wood':'벤치 목재'}


def material(key):
    name='시설 표면 · '+TITLES[key]
    existing=bpy.data.materials.get(name)
    if existing:return existing
    meta=json.loads((HERE/'surfaces.json').read_text(encoding='utf8'))[key]
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    shader=nodes.get('Principled BSDF')
    for suffix,data in (('base',False),('normal',True),('mr',True)):
        tex=nodes.new('ShaderNodeTexImage')
        tex.image=bpy.data.images.load(str(HERE/(key+'_'+suffix+'.jpg')),check_existing=True)
        tex.image.colorspace_settings.name='Non-Color' if data else 'sRGB'
        if not tex.image.packed_file:tex.image.pack()
        tex.extension='REPEAT'
        tex.location=(-530,{'base':300,'mr':0,'normal':-280}[suffix])
        if suffix=='base':link(tex.outputs['Color'],shader.inputs['Base Color'])
        elif suffix=='normal':
            normal=nodes.new('ShaderNodeNormalMap')
            normal.inputs['Strength'].default_value=.65
            normal.location=(-200,-280)
            link(tex.outputs['Color'],normal.inputs['Color'])
            link(normal.outputs['Normal'],shader.inputs['Normal'])
        else:
            separate=nodes.new('ShaderNodeSeparateColor')
            separate.location=(-200,0)
            link(tex.outputs['Color'],separate.inputs['Color'])
            link(separate.outputs['Green'],shader.inputs['Roughness'])
            link(separate.outputs['Blue'],shader.inputs['Metallic'])
    rgb=[c/255 for c in meta['daylight_srgb']]
    mat.diffuse_color=tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in rgb)+(1,)
    mat['사진']=meta['photo']
    mat['표면 근거']='현장 사진에서 분리한 표면 색·결과 빛 번짐. 반사율과 미세 요철 깊이는 실측하지 않았습니다.'
    mat['질감 반복 m']=float(meta['tile_metres'])
    return mat


def map_slot(obj,slot_index,repeat_in_metres):
    """Write metric UVs for the addressed material faces without altering other slots."""
    mesh=obj.data
    uv=mesh.uv_layers.active or mesh.uv_layers.new(name='시설 표면 좌표')
    normal_matrix=obj.matrix_world.to_3x3().inverted_safe().transposed()
    for face in mesh.polygons:
        if face.material_index!=slot_index:continue
        n=(normal_matrix@face.normal).normalized()
        if abs(n.z)<.72:
            # U follows the face tangent so skewed grandstand bars keep the same scale.
            den=max(1e-7,(n.x*n.x+n.y*n.y)**.5)
            ux,uy=-n.y/den,n.x/den
            for li in face.loop_indices:
                p=obj.matrix_world@mesh.vertices[mesh.loops[li].vertex_index].co
                uv.data[li].uv=((p.x*ux+p.y*uy)/repeat_in_metres,p.z/repeat_in_metres)
        else:
            for li in face.loop_indices:
                p=obj.matrix_world@mesh.vertices[mesh.loops[li].vertex_index].co
                uv.data[li].uv=(p.x/repeat_in_metres,p.y/repeat_in_metres)
