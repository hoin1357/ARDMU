"""Photographic ground joins between H2, H3, the raised court, and the H4 side lane."""
import gzip
import json
from pathlib import Path

import bpy
from mathutils import Vector
from campus_mesh import rgb_material
from ground_finish import material, mapping, BASE_UV

ASSETS=Path(__file__).resolve().parent/'shot_terrain_assets'
GROUND_PHOTO='https://www.dongyang.ac.kr/sites/dmu/images/sub/campus3-1.jpg'
ORTHO='https://smap.seoul.go.kr/'
PLAN='https://www.dongyang.ac.kr/bbs/dmu/699/62644/download.do#page=4'

def photo_material(style):
    base='stone' if style=='curb' else 'h2_pavers'
    name='2호관 · 안마당 '+('분홍빛 돌판' if style=='curb' else '적갈색 포장 띠')+' · 학교 현장사진'
    mat=bpy.data.materials.get(name)
    if mat:return mat
    mat=material(base).copy()
    mat.name=name
    bsdf=mat.node_tree.nodes.get('Principled BSDF')
    color=bsdf.inputs['Base Color'].links[0].from_node
    filename='curb-photo.jpg' if style=='curb' else 'inlay-photo.jpg'
    image=bpy.data.images.load(str(ASSETS/filename),check_existing=False)
    image.name=name+' · 색 표본';image.pack();color.image=image
    mat['근거']=GROUND_PHOTO
    mat['확인 범위']='공식 사진에서 읽은 화단 전면 돌의 이음 및 포장 띠. 면의 미세 요철과 광택은 실측하지 않았습니다.'
    return mat

def court_surfaces(roots):
    h3=roots['H3']
    # The legacy Boolean cut used this cadastrally mapped roof projection.
    # The physical footing and wall are registered independently in the base file.
    for obj in tuple(h3.children_recursive):
        if obj.get('부위')=='건물 지상 외곽 기준':
            bpy.data.objects.remove(obj,do_unlink=True)
    land=roots['LAND']
    collection=land.users_collection[0]
    styles={'unresolved_paving':('unresolved_paving',2.25),'h2_pavers':('h2_pavers',1.6),
            'curb':('stone',.68),'inlay':('h2_pavers',.62),'soil':('loam',1.4)}
    result=[]
    for s in json.loads(gzip.decompress((ASSETS/'court-surfaces.json.gz').read_bytes())):
        style=s['style'];name=s['name']
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(s['points'],[],s['faces']);mesh.update()
        obj=bpy.data.objects.new(name,mesh);collection.objects.link(obj)
        obj.parent=land
        obj['부위']=name
        obj['근거']=GROUND_PHOTO+' | '+ORTHO+' | '+PLAN
        obj['component_role']='walk_surface' if style in ('h2_pavers','unresolved_paving') else 'surface_detail'
        if style=='soil':obj['component_role']='walk_planting'
        if style=='base':
            mesh.materials.append(rgb_material('#a5a39d'))
            obj['미확인']='노출 기초의 실제 도장·재료 미확인'
        else:
            base,period=styles[style]
            mesh.materials.append(photo_material(style) if style in ('curb','inlay') else material(base))
            mapping(obj,{0:(base,period,0.)})
            # Already UV-mapped with the same surface material as the adjacent existing pavement.
            obj['보행면 자료판']=3
        result.append(obj)
    land['2·3호관 안마당 지면']='실제 외벽과 기존 표고 지면 사이의 투영 차를 닫았습니다. 돌 화단 높이·두께는 사진 비례, 나무 아래의 정확한 턱 위치는 미확인입니다.'
    return result

def apply(roots):
    if roots['LAND'].get('첨부 지면 수정판')==4:return
    court_surfaces(roots)
    from shot_terrain_assets.h4_path import apply as h4_apply
    h4_apply(roots)
    from shot_terrain_assets.h2_planting import apply as h2_apply
    h2_apply(roots)
    roots['LAND']['첨부 지면 수정판']=4
