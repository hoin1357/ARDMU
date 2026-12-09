"""Refine the photographed courtyard objects and playing-field hardware."""
import bpy
from fixture_surfaces import material, map_slot


def field_key(label,old_name):
    if '방구망' in label and ('기둥' in label or '지주' in label or '가로대' in label or '띠장' in label):
        return 'steel'
    if '방구망 하단' in label or '울타리 검은 가로판' in label:
        return 'dark_steel'
    if '보호대 가장자리' in label or '기둥 보호대' in label or '팔 아래 보호 덮개' in label or '골대 보호대' in label:
        return 'navy_pad'
    if '황색 기단' in label:return 'yellow_coat'
    if '림 연결쇠' in label or '붉은 림' in label:return 'rim_red'
    if '은색 난간' in label:return 'steel'
    if '골대 프레임' in label:return 'white_paint'
    if '골대 지주' in label or '뒤 대각 버팀대' in label:return 'steel'
    if '투명 보드 테두리' in label:
        return 'white_paint' if 'DBDED4' in old_name.upper() else 'steel'
    if '골망' in label or '림 아래 그물' in label:return 'net_cord'
    return None


def apply(scene,roots):
    import field_finish, plaza_finish, court_gutters, plaza_lighting_detail
    field_finish.apply(scene,roots)
    plaza_finish.apply(scene,roots)
    court_gutters.apply(scene,roots)
    plaza_lighting_detail.apply(scene,roots)
    bpy.context.view_layer.update()
    count=0
    for obj in roots['LAND'].children_recursive:
        if obj.type!='MESH' or obj.get('v3_field_finish'):
            continue
        label=str(obj.get('부위',''))
        slots={i:key for i,slot in enumerate(obj.data.materials) if slot and (key:=field_key(label,slot.name))}
        if slots and obj.data.users>1:obj.data=obj.data.copy()
        for i,key in slots.items():
            finish=material(key)
            map_slot(obj,i,finish['질감 반복 m'])
            obj.data.materials[i]=finish
            count+=1
    print('Outdoor fixture finishes:',count,'base hardware slots',flush=True)
