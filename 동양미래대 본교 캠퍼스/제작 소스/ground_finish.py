"""Photo-informed, UV-mapped finishes for the plaza, playing fields and stand.

UV distances are horizontal metres in the registered campus frame. Visible paint
patterns and large turf stripes remain the separate surveyed mesh geometry.
"""
from pathlib import Path
import math
import bpy

ASSETS = Path(__file__).resolve().parent / 'ground_assets'
PHOTO = 'https://m.blog.naver.com/money1950/224062473501'
SCHOOL = 'https://www.dongyang.ac.kr/sites/dmu/images/sub/campus1-2.jpg'
FIELD = 'https://www.dongyang.ac.kr/bbs/dmu/758/61351/download.do#page=18'
AIR = 'https://smap2.eseoul.go.kr:5432/tile.sqlite/ortho_drone_25cm_2025/10/542/479.jpg'
BASE_UV = '보행면 미터 UV'
FINE_UV = '보행면 근접 결 UV'
# title, colour swatch, tangent normal, roughness, relief strength
FINISH = {
    'lawn': ('광장 천연잔디', 'lawn', 'lawn', .94, .38),
    'pitch': ('축구장 인조잔디', 'pitch', 'pitch', .89, .43),
    'pitch_stripe': ('축구장 인조잔디 밝은 결', 'pitch_stripe', 'pitch', .85, .43),
    'pitch_line': ('축구장 흰 선', 'pitch_mark', 'pitch', .85, .43),
    'court': ('농구장 남색 코트', 'court', 'court', .78, .46),
    'court_light': ('농구장 담청색 코트', 'court_light', 'court', .78, .46),
    'court_red': ('농구장 적갈색 구역', 'court_red', 'court', .78, .46),
    'court_line': ('농구장 흰 선', 'sports_white', 'court', .76, .46),
    'pavers': ('광장 회색 블록', 'pavers', 'pavers', .88, .31),
    'pavers_dark': ('광장 진회색 블록', 'pavers_dark', 'pavers', .88, .31),
    'pavers_light': ('광장 연회색 블록', 'pavers_light', 'pavers', .88, .31),
    'pavers_warm': ('서편 황갈색 블록', 'pavers_warm', 'pavers', .89, .32),
    'stone': ('석재 경계·문턱', 'stone', 'stone', .84, .26),
    'deck': ('관람석 짙은 목재', 'timber', 'timber', .72, .32),
    'deck_end': ('관람석 목재 수직면', 'timber_end', 'timber_end', .81, .47),
    'loam': ('식재 홈 흙', 'loam', 'loam', .97, .55),
    'loam_yard': ('7호관 흙마당', 'soil_yard', 'loam', .94, .37),
    'woodland': ('수림과 식재대 지피', 'undergrowth', 'undergrowth', .95, .31),
    'lane': ('3·4호관 사이 어두운 포장', 'asphalt', 'asphalt', .91, .55),
    'h2_pavers': ('2호관 안마당 청회색 포석', 'pavers_h2', 'pavers_h2', .87, .31),
    'unresolved_paving': ('마당 포장 · 재료 미확인', 'open_pavement', 'open_pavement', .86, .31),
    'hq_landing': ('1호관 분홍회색 돌판', 'hq_landing', 'hq_landing', .70, .38),
    'hq_riser': ('1호관 분홍회색 단면', 'hq_riser', 'hq_riser', .78, .27),
}

FINE_REPEAT = {'lawn':.85,'pitch':.70,'pitch_stripe':.70,'pitch_line':.70,
               'court':.72,'court_light':.72,'court_red':.72,'court_line':.72,
               'loam_yard':1.40}

def pick(group, ob, slot):
    name = ob.name
    label = str(ob.get('부위', ''))
    full = name + ' ' + label
    if group == 'SITE':
        alias = {'광장 천연잔디':'광장 · 잔디', '석재 경계·문턱':'광장 · 회색 경계석',
                 '광장 회색 블록':'광장 · 밝은 회색 포석','광장 연회색 블록':'광장 · 연한 색 포장 구획',
                 '광장 진회색 블록':'광장 · 짙은 회색 포장 무늬'}
        return {
            '광장 · 잔디': ('lawn', 5.6, 0.),
            '광장 식재 흙': ('loam', 1.4, 0.),
            '광장 · 서쪽 황갈색 바닥': ('pavers_warm', 1.60, 0.),
            '광장 · 회색 경계석': ('stone', 1., 0.),
            '광장 · 밝은 회색 포석': ('pavers', 1.60, 0.),
            '광장 · 연한 색 포장 구획': ('pavers_light', 1.60, 0.),
            '광장 · 짙은 회색 포장 무늬': ('pavers_dark', 1.60, 0.),
        }.get(alias.get(slot.removeprefix('보행면 · '),slot))
    if group == 'HQ' and ('광장 입구의 세 단 돌계단' in name or '차양 밑 현관 참' in name):
        return 'hq_landing', 2.4, 0.
    if group != 'LAND':
        return None
    field_angle = -math.atan2(115,555)
    if label.startswith('지면 · '):
        if '흙마당' in label:
            return 'loam_yard', 1.4, 0.
        if any(kind in label for kind in ('수림','녹지','식재','수목 구역')):
            return 'woodland', 3.6, 0.
        if '2호관 안마당' in label and '포장' in label:
            return 'h2_pavers', 1.60, 0.
        if any(kind in label for kind in ('정문 앞 보도','긴 보도','외부 마당과 보행 공간','외부 포장')):
            return 'unresolved_paving', 2.25, 0.
    if '3·4호관 사이 · 어두운 포장' in full:
        return 'lane', 1.20, 0.
    if '식재 흙' in label:
        return 'loam', 1.40, 0.
    if '황갈색 블록 포장' in full:
        return 'pavers_warm', 1.60, 0.
    if '6호관 앞 관람석 위' in full and '포장' in full:
        return 'pavers', 2.40, field_angle
    if '축구장 인조잔디' in full:
        return 'pitch', 4., field_angle
    if '잔디 색띠' in full:
        return 'pitch_stripe', 4., field_angle
    if '농구장 청색 바닥' in full or label == '농구장 · 자유투 구역':
        return 'court_light', 1.44, field_angle
    if '남색 경기 면' in full:
        return 'court', 1.44, field_angle
    if '붉은 띠' in full and '농구장' in full:
        return 'court_red', 1.44, field_angle
    if 'DBDED4' in slot or slot in ('보행면 · 농구장 흰 선','보행면 · 축구장 흰 선'):
        if label.startswith('축구장 · ') and not any(key in label for key in ('골망','프레임','골대','지주')):
            return 'pitch_line', 4., field_angle
        if label.startswith('농구장 · ') and any(key in label for key in ('선','반원','중앙원')):
            return 'court_line', 1.44, field_angle
    if '관람석 ·' in label and any(key in label for key in ('목재 좌석','좁은 중간 계단','중앙 단상')):
        return 'deck', 1.85, field_angle
    if '흙이 보이는 식재 홈' in label:
        return 'loam', 1.40, field_angle
    return None


def image_for(stem, normal=False):
    name = '보행면 · 현장 · ' + stem
    img = bpy.data.images.get(name)
    if img:
        return img
    img = bpy.data.images.load(str(ASSETS / (stem + '.jpg')), check_existing=False)
    img.name = name
    if normal:
        img.colorspace_settings.name = 'Non-Color'
    img.pack()
    return img


def material(key):
    title, colour, normal, rough, strength = FINISH[key]
    name = '보행면 · ' + title + ' · 현장사진'
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Specular IOR Level'].default_value = .30
    base_coordinates = nodes.new('ShaderNodeUVMap')
    base_coordinates.uv_map = BASE_UV
    base_coordinates.location = (-780,230)
    fine_coordinates = nodes.new('ShaderNodeUVMap')
    fine_coordinates.uv_map = FINE_UV if key in FINE_REPEAT else BASE_UV
    fine_coordinates.location = (-780,-130)
    tex = nodes.new('ShaderNodeTexImage')
    tex.location = (-500,220)
    tex.image = image_for(colour+'_base')
    links.new(base_coordinates.outputs['UV'],tex.inputs['Vector'])
    links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    if normal:
        tx = nodes.new('ShaderNodeTexImage')
        tx.location = (-500,-100)
        tx.image = image_for(normal+'_normal',True)
        links.new(fine_coordinates.outputs['UV'],tx.inputs['Vector'])
        bump = nodes.new('ShaderNodeNormalMap')
        bump.location = (-210,-100)
        bump.inputs['Strength'].default_value = strength
        links.new(tx.outputs['Color'],bump.inputs['Color'])
        links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])
    orm_name = (normal or colour)+'_orm'
    if (ASSETS/(orm_name+'.jpg')).exists():
        packed = nodes.new('ShaderNodeTexImage')
        packed.location=(-500,-400)
        packed.image=image_for(orm_name,True)
        links.new(fine_coordinates.outputs['UV'],packed.inputs['Vector'])
        channels=nodes.new('ShaderNodeSeparateColor')
        channels.location=(-245,-390)
        links.new(packed.outputs['Color'],channels.inputs['Color'])
        links.new(channels.outputs['Green'],bsdf.inputs['Roughness'])
        links.new(channels.outputs['Blue'],bsdf.inputs['Metallic'])
    mat['campus_ground']=True
    if key.startswith('hq_'):
        sources=('https://www.youtube.com/watch?v=Mqz-5McRxAs&t=122s',SCHOOL)
    elif key.startswith(('pitch','court')):
        sources=(FIELD,PHOTO,AIR)
    elif key=='h2_pavers':
        sources=('https://www.dongyang.ac.kr/sites/dmu/images/sub/campus3-1.jpg',PHOTO)
    elif key in ('loam_yard','woodland','unresolved_paving','lane'):
        sources=(PHOTO,AIR)
    else:
        sources=(SCHOOL,PHOTO)
    mat['근거'] = ' | '.join(sources)
    mat['정밀도'] = '사진에서 채취한 표본과 각 표면의 색·결을 재구성. 제품, 미세 굴곡과 물성은 실측하지 않았습니다.'
    if key in ('woodland','unresolved_paving','loam_yard'):
        mat['확인 범위'] = '항공사진에 보이는 구역과 넓은 색조가 기준입니다. 가려진 지면 위의 낙엽·나무·포장 줄눈 위치는 미확인입니다.'
    return mat


def mapping(ob, slots):
    mesh = ob.data
    layers = mesh.uv_layers
    old_active = layers.active.name if layers.active else None
    old_render = next((layer.name for layer in layers if layer.active_render),None)
    if BASE_UV not in layers:
        layers.new(name=BASE_UV)
    needs_fine = any(desc[0] in FINE_REPEAT for desc in slots.values())
    if needs_fine and FINE_UV not in layers:
        layers.new(name=FINE_UV)
    uv = layers[BASE_UV]
    fine = layers.get(FINE_UV) if needs_fine else None
    verts = [ob.matrix_world @ v.co for v in mesh.vertices]
    normal_matrix = ob.matrix_world.to_3x3().inverted_safe().transposed()
    side_slot = next((i for i,choice in slots.items() if choice[0] in ('deck_end','hq_riser')),None)
    for face in mesh.polygons:
        desc = slots.get(face.material_index)
        if not desc:
            continue
        key, repeat, angle = desc
        c, s = math.cos(angle), math.sin(angle)
        normal = (normal_matrix @ face.normal).normalized()
        horizontal = abs(normal.z) >= .6
        if key in ('deck','hq_landing') and not horizontal and side_slot is not None:
            face.material_index=side_slot
        for loop_index in face.loop_indices:
            p = verts[mesh.loops[loop_index].vertex_index]
            u = p.x*c + p.y*s
            v = -p.x*s + p.y*c
            if not horizontal:
                # Retain long wood fibres parallel to the stand even on risers.
                if abs(normal.x*c + normal.y*s) > .75:
                    u = v
                v = p.z
            uv.data[loop_index].uv = (u/repeat, v/repeat)
            if fine:
                fine_scale=FINE_REPEAT.get(key,repeat)
                fine.data[loop_index].uv=(u/fine_scale, v/fine_scale)
    if old_active:
        layers.active=layers[old_active]
    if old_render:
        layers[old_render].active_render=True
    mesh.update()


def apply(scene, roots):
    counts = {}
    for group in ('SITE','LAND','HQ'):
        if group not in roots:
            continue
        for ob in roots[group].children_recursive:
            if ob.type != 'MESH' or '모름' in ob.name or '미확인' in ob.name or ob.get('보행면 자료판') == 3:
                continue
            slots = {i: choice for i, slot in enumerate(ob.data.materials)
                     if slot and (choice := pick(group,ob,slot.name))}
            if not slots:
                continue
            if ob.data.users > 1:
                ob.data = ob.data.copy()
            deck=next((desc for desc in slots.values() if desc[0]=='deck'),None)
            if deck:
                side_index=len(ob.data.materials)
                ob.data.materials.append(material('deck_end'))
                slots[side_index]=('deck_end',deck[1],deck[2])
            if group=='HQ' and '광장 입구의 세 단 돌계단' in ob.name and any(d[0]=='hq_landing' for d in slots.values()):
                side_index=len(ob.data.materials)
                ob.data.materials.append(material('hq_riser'))
                slots[side_index]=('hq_riser',2.4,0.)
            mapping(ob,slots)
            for i, (key, repeat, _) in slots.items():
                ob.data.materials[i] = material(key)
                counts[key] = counts.get(key,0) + 1
            ob['보행면 자료판']=3
    scene['보행면 마감 근거'] = PHOTO+' | '+SCHOOL+' | '+FIELD
    print('Ground finishes', counts, flush=True)
    return counts
