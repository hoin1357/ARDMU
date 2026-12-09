"""Append the same animated player seen in the HTML to the editable campus scene."""
from pathlib import Path
import argparse
import json
import math
import bpy
from mathutils import Vector


def place(scene_path,character_path,walk_path):
    bpy.ops.wm.open_mainfile(filepath=str(scene_path))
    scene=bpy.context.scene
    scene.frame_set(1)
    x,y,z,_=json.loads(walk_path.read_text(encoding='utf-8-sig'))['starts']['main']
    with bpy.data.libraries.load(str(character_path),link=False) as (available,new):
        if '동그래' not in available.collections:
            raise ValueError('The editable character collection is missing')
        new.collections=['동그래']
    coll=new.collections[0]
    scene.collection.children.link(coll)
    root=next(obj for obj in coll.all_objects if obj.name=='Donggrae')
    # Keep animation transform channels on the asset, and place the parent anchor separately.
    anchor=bpy.data.objects.new('동그래 · 잔디광장 시작 위치',None)
    coll.objects.link(anchor)
    root.parent=anchor
    anchor.location=(x,-z,y)
    anchor.rotation_euler.z=math.pi
    anchor['배치']='웹과 같은 시작 지점. 발 원점은 지면 위. 그림 참고용 정면 방향은 광장 쪽.'
    root['character_name']='동그래'
    stage=scene.camera.users_collection[0]
    cam=bpy.data.cameras.new('동그래와 잔디광장')
    cam.type='PERSP'
    cam.lens=40
    view=bpy.data.objects.new(cam.name,cam)
    stage.objects.link(view)
    view.location=anchor.location+Vector((2.7,6.3,1.70))
    view.rotation_euler=((anchor.location+Vector((0,0,.85)))-view.location).to_track_quat('-Z','Y').to_euler()
    cam['받침 높이']=scene.camera.data['받침 높이']
    view.hide_set(True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(scene_path),compress=True)
    print('Donggrae',tuple(anchor.location),len(coll.all_objects),'objects',flush=True)


if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('scene',type=Path)
    cli.add_argument('character',type=Path)
    cli.add_argument('walk_data',type=Path)
    args=cli.parse_args()
    place(args.scene.resolve(),args.character.resolve(),args.walk_data.resolve())
