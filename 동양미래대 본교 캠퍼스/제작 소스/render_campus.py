from pathlib import Path
import sys
import bpy


out=Path(sys.argv[1]).resolve()
mode=sys.argv[2] if len(sys.argv)>2 else 'preview'
bpy.ops.wm.open_mainfile(filepath=str(out/'campus.blend'))
scene=bpy.context.scene
# The street-level skyline lies outside the campus overview's map boundary.
for obj in scene.objects:
    if obj.get('component_role') == 'distant_scenery':
        obj.hide_render = True
views={
    'all':('캠퍼스 전체 · 동쪽에서','학교 전체'),
    'main':('본교 · 잔디광장과 운동장','본교와 운동장'),
    'top':('캠퍼스 · 수직 배치','위에서 본 캠퍼스'),
}
keys=sys.argv[3:] or (['all','main','top'] if mode=='preview' else ['all','main'])
scene.cycles.samples=2 if mode=='preview' else 15
scene.render.resolution_x=840 if mode=='preview' else 1560
scene.render.resolution_y=494 if mode=='preview' else 918
scene.render.resolution_percentage=100
for key in keys:
    cam,title=views[key]
    scene.camera=bpy.data.objects[cam]
    scene.render.filepath=str(out/(title+('-검토' if mode=='preview' else '')+'.png'))
    bpy.context.view_layer.update()
    bpy.ops.render.render(write_still=True)
    print('rendered',scene.render.filepath,flush=True)
