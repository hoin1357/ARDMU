"""Extend the verified courtyard .blend. Inputs and outputs are local to this project."""
from pathlib import Path
import argparse
import importlib
import json
import math
import sys

import bpy
from mathutils import Vector

SRC=Path(__file__).resolve().parent
sys.path.insert(0,str(SRC))
from campus_mesh import Hall, new_collection


HALL_MODULE={
    'H2':'facade_23','H3':'facade_23','H4':'facade_45','H5':'facade_45',
    'H6':'facade_68','H8':'facade_68','H7':'facade_7',
}
OWN_SHELL={'H2','H3','H4','H6','H8'}


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def old_roots(scene):
    return {obj.name.split(' · ')[0]:obj for obj in scene.objects if obj.type=='EMPTY'
            and obj.parent is None and obj.name.startswith(('HQ ·','LIB ·','LINK ·','SITE ·'))}


def set_original_roots(roots):
    for code,obj in roots.items():
        obj['campus_id']=code
        obj['campus_group']='main'
        obj['room_enabled']=False
        obj['interior_planned']=code in ('HQ','LIB')
        obj['access_mode']='exterior'

def exposed_lower_wall(h):
    """Unverified finish where the 4th hall projects above the sampled slope."""
    from campus_dem import ground_z
    label='경사 아래 드러나는 외벽 · 세부 모름'
    for i in range(len(h.poly)):
        _,_,length,_=h.edge(i)
        steps=math.ceil(length)
        samples=[]
        for k in range(steps+1):
            x,y,_=h.point(i,k/steps,0,.005)
            samples.append((x,y,min(h.z0,ground_z(x,y)-.08)))
        for a,b in zip(samples,samples[1:]):
            if min(a[2],b[2])>=h.z0-.07:
                continue
            pts=[a,b,(*b[:2],h.z0),(*a[:2],h.z0)]
            unique=[]
            for pt in pts:
                if pt not in unique:
                    unique.append(pt)
            if len(unique)>=3:
                h.face(label,unique,'#bebfb9')
    h.roles[label]='terrain_adaptation'
    h.note('낮은 쪽 외벽','서울 2025년 표고자료에서 바닥과 접할 때까지 연결. 사진 미확인 마감과 개구부는 회색.')


def build_halls(scene,records):
    result={}
    main=new_collection(scene.collection,'구로 본교 · 외관')
    for key,module_name in HALL_MODULE.items():
        h=Hall(key,records[key],main)
        if h.z0 is None or h.z1 is None:
            raise ValueError(f'{key} photo/terrain height registration missing')
        if key not in OWN_SHELL:
            h.shell(h.poly,h.z0,h.z1)
        importlib.import_module(module_name).build(h)
        if key=='H4':
            exposed_lower_wall(h)
        h.finish()
        h.note('실내 상태','외관만 구현. 내부로 들어가는 기능은 꺼져 있습니다.')
        future=new_collection(h.collection,'향후 실내 · '+h.name)
        future['편집 안내']='도면이나 현장 사진이 확보되면 이 모음에 층별 바닥·벽·가구를 추가합니다.'
        result[key]=h.root
    site=Hall('LAND',{},main)
    import grounds
    grounds.build(site)
    import street_details
    street_details.build(site)
    site.finish()
    result['LAND']=site.root
    return result


def aerial_guide(scene):
    meta=read(SRC/'campus_aerial.json')
    x0,y0,x1,y1=meta['world_edge_bounds_m']
    image=bpy.data.images.load(str(SRC/'campus_aerial.jpg'),check_existing=False)
    image.name='구로 캠퍼스 · 축척 항공사진'
    image.pack()
    layer=new_collection(scene.collection,'구로 캠퍼스 · 배치 확인')
    ob=bpy.data.objects.new('항공사진 전체 · 눈 아이콘으로 겹쳐 보기',None)
    layer.objects.link(ob)
    ob.empty_display_type='IMAGE'
    ob.data=image
    ob.location=((x0+x1)/2,(y0+y1)/2,65.)
    ob.empty_display_size=max(x1-x0,y1-y0)
    ob.empty_image_depth='FRONT'
    ob.color=(1,1,1,.55)
    ob.use_empty_image_alpha=True
    ob.show_empty_image_perspective=False
    ob.show_empty_image_only_axis_aligned=True
    ob.hide_render=True
    ob.hide_set(True)
    ob['근거']=meta['source']
    ob['사용법']='위에서 보기(숫자패드 7)에서 이 이미지의 눈을 켜면 높이와 무관하게 항공사진을 겹쳐 볼 수 있습니다.'


def view_camera(scene,stage,name,points,direction,aspect=1.7,padding=1.08):
    cam=bpy.data.cameras.new(name)
    cam.type='ORTHO'
    cam.clip_end=3000
    camera=bpy.data.objects.new(name,cam)
    stage.objects.link(camera)
    unit=Vector(direction).normalized()
    quat=(-unit).to_track_quat('-Z','Y')
    inv=quat.inverted()
    frame=[inv@Vector(p) for p in points]
    low=[min(p[i] for p in frame) for i in range(3)]
    high=[max(p[i] for p in frame) for i in range(3)]
    mid=Vector([(lo+hi)/2 for lo,hi in zip(low,high)])
    target=quat@mid
    camera.location=target+unit*max(500,high[2]-low[2]+160)
    camera.rotation_euler=quat.to_euler()
    cam.ortho_scale=max(high[0]-low[0],(high[1]-low[1])*aspect)*padding
    cam['받침 높이']=-3.
    camera.hide_set(True)
    return camera,target


def cameras(scene,records,roots):
    stage=scene.camera.users_collection[0]
    main_pts=[]
    for key,root in roots.items():
        for ob in root.children_recursive:
            if ob.type!='MESH' or ob.get('component_role') == 'distant_scenery':
                continue
            bounds=[ob.matrix_world@Vector(p) for p in ob.bound_box]
            main_pts.extend(bounds)
    # At this angle the sports ground, central courtyard and street-side halls are all legible.
    hero,target=view_camera(scene,stage,'캠퍼스 전체 · 동쪽에서',main_pts,(.66,-1.12,.83))
    main,main_target=view_camera(scene,stage,'본교 · 잔디광장과 운동장',main_pts,(-.38,-1.10,1.0))
    aerial,_=view_camera(scene,stage,'캠퍼스 · 수직 배치',main_pts,(0,0,1))
    floor=min((roots['LAND'].matrix_world@ob.matrix_local@Vector(c)).z
              for ob in roots['LAND'].children if ob.type=='MESH' for c in ob.bound_box)
    for view in (hero,main,aerial):
        view.data['받침 높이']=floor-.25
    scene.view_settings.exposure=.13
    scene.camera=main
    scene.render.resolution_x=1600
    scene.render.resolution_y=940
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                sp=area.spaces.active
                sp.clip_end=3000
                sp.region_3d.view_distance=main.data.ortho_scale*1.13
                sp.region_3d.view_location=main_target
                sp.region_3d.view_rotation=main.rotation_euler.to_quaternion()
                sp.region_3d.view_perspective='ORTHO'
    return hero,main,aerial


def save_docs(scene):
    guide=bpy.data.texts.new('전체 캠퍼스 · 편집 안내')
    guide.use_fake_user=True
    guide.write('구로 본교 1~8호관과 도서관, 잔디광장과 운동장을 같은 수평 좌표로 배치했습니다. 단위는 미터입니다.\n'
                '현재 야외만 걸을 수 있습니다. 대학본부와 도서관에는 다음 단계의 실내 작업을 위한 4층 문턱 기준과 별도 문짝이 있습니다.\n'
                '다른 건물은 한 동씩 선택해 외피와 지붕을 수정할 수 있습니다. 미래의 층과 가구는 건물 아래 향후 실내 모음에 추가하세요.\n'
                '8호관을 선택하면 지상 출입부와 그 위의 운동장을 함께 볼 수 있습니다. 운동장 아래 실내는 닫혀 있습니다.\n'
                '건물 루트의 사용자 속성에서 사진, 자료의 시기, 높이 및 확인이 어려운 곳을 확인하세요.\n')
    scene['단위']='로컬 미터. 축척·검증한 지면 위치는 기존 잔디광장에 정합.'
    scene['시설 범위']='동양미래대학교 구로 본교 1~8호관, 도서관, 잔디광장과 운동장'


def export(roots,out):
    for obj in bpy.context.scene.objects:
        obj.select_set(False)
    selected=set()
    for root in roots.values():
        selected.add(root)
        selected.update(ob for ob in root.children_recursive if ob.type=='MESH' or ob.get('campus_room')
                        or ob.get('planDoorMotion') is not None
                        or ob.get('component_role') in (
                            'floor_registration_anchor','tree_placement_anchor','uncertainty_annotation'))
    for ob in selected:
        ob.select_set(True)
    land = roots.get('LAND')
    bpy.ops.export_scene.gltf(filepath=str(out/'campus.glb'),export_format='GLB',use_selection=True,
                              export_extras=True,export_cameras=False,export_lights=False,export_materials='EXPORT',
                              export_copyright=land.get('수목 원작','') if land else '')
    for ob in selected:
        ob.select_set(False)


def build(original,out):
    out.mkdir(exist_ok=True,parents=True)
    bpy.ops.wm.open_mainfile(filepath=str(original))
    scene=bpy.context.scene
    scene.name='동양미래대학교 구로 캠퍼스'
    roots=old_roots(scene)
    assert set(roots)=={'HQ','LIB','LINK','SITE'}
    set_original_roots(roots)
    data=read(SRC/'footprints-main.json')['buildings']
    roots.update(build_halls(scene,data))
    bpy.context.view_layer.update()
    import exterior_details
    import plaza_fixtures
    import tree_detail
    import facade_finish
    import ground_finish
    import facade_hardware
    import fixture_finish
    import ground_daylight
    import shot_terrain
    import shot_entrances
    import shot_envelopes
    import shot_sidewalls
    import shot_planting
    import shot_plaza_windows
    import patrol_hqlib
    import patrol_h23
    import patrol_h45
    import patrol_h678
    import patrol_grounds
    import patrol_paths
    import patrol_gate
    import patrol_uncertainty
    import social_field
    import social_halls
    import social_h8
    import social_plaza
    import scene_plaza
    import scene_h7
    import scene_h8
    import edge_material
    import street_gate_approaches
    import street_gate_details
    import campus_rear_gate
    import campus_driveway
    import scene_vista
    import scene_bark
    exterior_details.apply(scene,roots)
    plaza_fixtures.apply(scene,roots)
    tree_detail.apply(scene,roots)
    bpy.context.view_layer.update()
    facade_finish.apply(scene,roots)
    facade_hardware.apply(scene,roots)
    shot_terrain.apply(roots)
    bpy.context.view_layer.update()
    ground_finish.apply(scene,roots)
    fixture_finish.apply(scene,roots)
    bpy.context.view_layer.update()
    shot_sidewalls.apply(roots)
    shot_plaza_windows.apply(roots)
    shot_entrances.apply(roots)
    shot_envelopes.apply(roots)
    bpy.context.view_layer.update()
    shot_planting.apply(roots)
    bpy.context.view_layer.update()
    patrol_hqlib.apply(roots)
    patrol_h23.apply(roots)
    patrol_h45.apply(roots)
    patrol_h678.apply(roots)
    patrol_grounds.apply(roots)
    bpy.context.view_layer.update()
    patrol_paths.apply(roots)
    bpy.context.view_layer.update()
    patrol_gate.apply(roots)
    social_halls.apply(roots)
    social_field.apply(roots)
    social_h8.apply(roots)
    social_plaza.apply(roots)
    scene_plaza.apply(roots)
    scene_h7.apply(roots)
    scene_h8.apply(roots)
    edge_material.apply(roots)
    street_gate_approaches.apply(roots)
    street_gate_details.apply(roots)
    campus_rear_gate.apply(roots)
    campus_driveway.apply(roots)
    scene_vista.apply(roots)
    bpy.context.view_layer.update()  # Re-evaluate the revised tree geometry.
    scene_bark.apply(roots)
    patrol_uncertainty.apply(roots)
    bpy.context.view_layer.update()
    ground_daylight.apply(scene,roots)
    aerial_guide(scene)
    cameras(scene,data,roots)
    from native_daylight import apply as set_daylight
    set_daylight(scene)
    save_docs(scene)
    from photo_survey import apply as apply_photo_survey
    apply_photo_survey(roots)
    from campus_facade_photo_fix import apply_existing as finish_board_colours
    finish_board_colours(scene)
    from campus_room_models import apply as add_room_models
    add_room_models(scene,roots)
    export(roots,out)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'campus.blend'),compress=True)
    print('Campus saved',out,len(roots),'roots',flush=True)


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--base',type=Path,default=SRC/'광장 원본.blend')
    cli.add_argument('--out',type=Path,default=SRC/'build')
    args=cli.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:])
    build(args.base.resolve(),args.out.resolve())
