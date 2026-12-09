"""Apply registered Seoul 2025 aerial roof finishes to upward surfaces only.

Native metre-space mapping and packed RGB textures survive the GLB export.
The observed top of a shell may be mapped independently of its unknown sides.
"""
import json
from pathlib import Path

import bpy


ASSETS=Path(__file__).with_name('facade_tiles')/'roof'
META=json.loads((ASSETS/'roofs.json').read_text(encoding='utf8'))
# Exact object/part names exclude openings, canopy soffits and raised equipment.
PARTS={
    'HQ':{'지붕 중립 바탕':'hq_high','앞동 몸체':'hq_low',
          '고층동 · 경인로 쪽 남색 패널 · 반사면':'hq_upper_panels',
          '전면동 · 경인로 쪽 남색 패널 · 반사면':'hq_low_panels'},
    'LIB':{'도서관 | 서쪽 돌출부 바탕':'library','도서관 | 형상만 확인한 바탕':'library',
           '서측 옥탑 · 모서리 마감':'library'},
    'H2':{'도면 · 후퇴한 7층과 지붕':'h2','하부 평지붕':'h2'},
    'H3':{'동쪽 흰 지붕 · 항공사진과 높이 단면':'h3_east','서쪽 흰 지붕 · 항공사진과 높이 단면':'h3_west'},
    'H4':{'서울시 입체지도 단면을 따른 금속 지붕':'h4'},
    'H5':{'본체 · 지붕':'h5','남측 옥탑 · 지붕':'h5'},
    'H6':{'옥상 중앙 피복':'h6','서쪽 옥탑 · 서울시 3D 주 상면':'h6',
          **{f'옥상 사선 패널 {i} · 패널 면':'h6_panels' for i in range(1,5)}},
    'H7':{'항공사진에서 보이는 회갈색 주 지붕':'h7'},
    'H8':{'운동장 위 금속 차양':'h8','북서쪽 옥탑 · 서울시 3D 상면':'h8','옥탑 위 직사각 내부':'h8'},
}


def material(key):
    name='2025 항공 정합 · 옥상 표면 · '+key
    if (existing:=bpy.data.materials.get(name)):
        return existing
    spec=META[key]
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    mat['source']=spec['source']
    mat['surface_family']='aerial_roof_'+key
    mat['근거']='2025년 서울시 25cm 항공사진 · 노출 표면의 색·결. 반사도 실측값 미확인.'
    mat['world_bounds_m']=spec['world_bounds']
    mat.diffuse_color=(*[(n/255.)**2.2 for n in spec['median_srgb']],1.)
    nodes=mat.node_tree.nodes
    surface=nodes.get('Principled BSDF')
    reflective=key.endswith('panels')
    metal_sheet=key=='h4'
    surface.inputs['Metallic'].default_value=.38 if reflective else .26 if metal_sheet else .01
    surface.inputs['Roughness'].default_value=.32 if reflective else .48 if metal_sheet else .82
    image=bpy.data.images.load(str(ASSETS/spec['image']),check_existing=True)
    image.name='서울 2025 지붕 · '+key
    image.pack()
    image.filepath='//facade_tiles/roof/'+spec['image']
    texture=nodes.new('ShaderNodeTexImage')
    texture.image=image
    texture.extension='EXTEND'
    texture.label='옥상 정사영상 표면'
    mat.node_tree.links.new(texture.outputs['Color'],surface.inputs['Base Color'])
    packed=bpy.data.images.load(str(ASSETS/spec['orm']),check_existing=True)
    packed.name='서울 2025 지붕 마감 · '+key
    packed.colorspace_settings.name='Non-Color'
    packed.pack()
    packed.filepath='//facade_tiles/roof/'+spec['orm']
    sampled=nodes.new('ShaderNodeTexImage')
    sampled.image=packed
    sampled.extension='EXTEND'
    split=nodes.new('ShaderNodeSeparateColor')
    mat.node_tree.links.new(sampled.outputs['Color'],split.inputs['Color'])
    mat.node_tree.links.new(split.outputs['Green'],surface.inputs['Roughness'])
    mat.node_tree.links.new(split.outputs['Blue'],surface.inputs['Metallic'])
    return mat


def apply(scene,roots):
    counts={}
    for code,labels in PARTS.items():
        changed=0
        for obj in roots[code].children_recursive:
            if obj.type!='MESH':
                continue
            key=labels.get(obj.name) or labels.get(obj.get('부위'))
            if code=='LIB' and obj.name.startswith('도로 쪽 청회색 줄무늬 판') and '반사' in obj.name:
                key='library_panels'
            if not key:
                continue
            if obj.data.users>1:
                obj.data=obj.data.copy()
            mesh=obj.data
            normal_matrix=obj.matrix_world.to_3x3().inverted_safe().transposed()
            polygons=[p for p in mesh.polygons if (normal_matrix @ p.normal).normalized().z>.80]
            if not polygons:
                continue
            mat=material(key)
            slot=mesh.materials.find(mat.name)
            if slot<0:
                slot=len(mesh.materials)
                mesh.materials.append(mat)
            uv=mesh.uv_layers.active or mesh.uv_layers.new(name='UVMap')
            xmin,ymin,xmax,ymax=META[key]['world_bounds']
            if key=='h6_panels':
                corners=[(obj.matrix_world @ mesh.vertices[mesh.loops[i].vertex_index].co).xy
                         for i in polygons[0].loop_indices]
                edges=[b-a for a,b in zip(corners,corners[1:]+corners[:1])]
                axis=max(edges,key=lambda e:e.length).normalized()
                if axis.x<0:
                    axis=-axis
                vertices=[(obj.matrix_world @ mesh.vertices[mesh.loops[i].vertex_index].co).xy
                          for p in polygons for i in p.loop_indices]
                u_all=[v.dot(axis) for v in vertices]
                v_all=[v.y*axis.x-v.x*axis.y for v in vertices]
                u_min,u_max=min(u_all),max(u_all)
                v_min,v_max=min(v_all),max(v_all)
            for poly in polygons:
                poly.material_index=slot
                positions=[(obj.matrix_world @ mesh.vertices[mesh.loops[i].vertex_index].co).xy
                           for i in poly.loop_indices]
                if key=='h6_panels':
                    # The long axis of each actual panel is oblique to the roof.
                    u_values=[v.dot(axis) for v in positions]
                    v_values=[v.y*axis.x-v.x*axis.y for v in positions]
                    for index,u,v in zip(poly.loop_indices,u_values,v_values):
                        uv.data[index].uv=((u-u_min)/(u_max-u_min),(v-v_min)/(v_max-v_min))
                    continue
                for index,point in zip(poly.loop_indices,positions):
                    uv.data[index].uv=((point.x-xmin)/(xmax-xmin),(point.y-ymin)/(ymax-ymin))
            obj['옥상 표면 근거']='서울시 2025 항공사진. 위에서 드러나는 표면에만 적용.'
            changed+=len(polygons)
        counts[code]=changed
    if not all(counts.values()):
        raise RuntimeError('Expected roof surfaces missing: '+str(counts))
    print('Aerial roof surface polygons',counts,flush=True)
    return counts
