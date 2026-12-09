"""Reload the deliverables and verify the separate exteriors, entries, scale and payload."""
from pathlib import Path
from collections import Counter
import hashlib
import json
import math
import re
import struct
import sys
import bpy
import numpy as np


def identify(o):
    return o.get('campus_id') if o.parent is None else None


base=Path(sys.argv[1])
blend=base/'campus.blend'
glb=base/'campus.glb'
if not blend.exists():
    blend=base/'동양미래대 전체 캠퍼스.blend'
    glb=base/'동양미래대 전체 캠퍼스.glb'
expected={'HQ','LIB','SITE','LINK','LAND','H2','H3','H4','H5','H6','H7','H8'}
bpy.ops.wm.open_mainfile(filepath=str(blend))
scene=bpy.context.scene
assert scene.unit_settings.system=='METRIC' and scene.unit_settings.scale_length==1
roots={identify(o):o for o in scene.objects if identify(o)}
assert set(roots)==expected, set(roots)^expected
floor_ids={'1h-1f','1h-4f','lib-1f','lib-4f','3h-1f','4h-1f','4h-6f','6h-1f'}
registered={o.get('campus_plan_root') for o in scene.objects if o.get('campus_plan_root')}
if registered:
    assert registered==floor_ids
    assert {'HQ','LIB','H3','H4','H6'} <= {k for k,v in roots.items() if v['room_enabled']}
elif not any(o.get('survey_plan') for o in scene.objects):
    assert not any(v['room_enabled'] for v in roots.values())
assert {k for k,v in roots.items() if v.get('interior_planned')}=={'HQ','LIB'}
assert scene.camera.name.startswith('본교 ·')
assert all(im.packed_file for im in bpy.data.images if im.source=='FILE' and im.users>0)
counts={}
for key,root in roots.items():
    meshes=[o for o in root.children_recursive if o.type=='MESH']
    assert meshes,key
    roles=Counter(o.get('component_role') for o in meshes)
    if key in ('HQ','LIB'):
        assert roles['door_leaf']==(6 if key=='HQ' else 4)
        assert any(o.get('component_role')=='floor_registration_anchor' for o in root.children_recursive)
    elif key not in ('LAND','SITE','LINK'):
        assert any(c.name.startswith('향후 실내') for c in root.users_collection[0].children),key
        assert roles['facade_detail'] and roles['footprint_shell'],(key,roles)
        assert float(root['eave_z'])>float(root['base_z']),key
    count=0
    for obj in meshes:
        coords=np.empty(len(obj.data.vertices)*3,np.float32)
        obj.data.vertices.foreach_get('co',coords)
        assert np.isfinite(coords).all() and len(coords)>0,obj.name
        assert obj.data.polygons and not obj.data.validate(verbose=False,clean_customdata=False),obj.name
        count+=len(obj.data.polygons)
    counts[key]={'objects':len(meshes),'faces':count}
blob=glb.read_bytes()
assert blob[:4]==b'glTF' and struct.unpack('<II',blob[4:12])==(2,len(blob))
size,kind=struct.unpack('<I4s',blob[12:20])
assert kind==b'JSON'
gltf=json.loads(blob[20:20+size])
if registered:
    exported_parts=[n.get('extras',{}) for n in gltf['nodes']]
    assert {part['campus_plan_floor'] for part in exported_parts if 'campus_plan_floor' in part}==floor_ids
    assert {part['campus_plan_photo'] for part in exported_parts if 'campus_plan_photo' in part}==floor_ids
    assert not any(part.get('campus_room') for part in exported_parts)
    expected_poses={}
    for part in exported_parts:
        if 'survey_plan' not in part:continue
        plan=json.loads(part['survey_plan'])
        for field in ('doors','interiorDoors'):
            for door in plan.get(field,[]):
                # A passage is a bare opening. Each actual leaf starts shut,
                # whether the player can subsequently click it or not.
                opened=door.get('mode')=='passage'
                assert door['opened'] is opened,(plan['id'],door.get('key'))
                if door.get('key'):expected_poses[door['key']]=opened
    for part in exported_parts:
        if 'survey_door_leaf' not in part:continue
        key=part['survey_door_key']
        if 'survey_facade_frame' in part:
            # The connected outdoor bank is registered to the facade's local
            # frame independently of the linked room's inner plan leaf.
            assert len(part['survey_facade_frame'])==6 and not part['survey_door_baked_open'],key
            assert not part.get('plaza_door_baked_open',False),key
        else:
            assert bool(part['survey_door_baked_open'])==expected_poses[key],key
    # Keep the opening axes and the attached leaf meshes editable in Blender
    # and usable in the exported GLB. A visible closed panel alone is insufficient.
    authoring_hinges=Counter(o['planDoorKey'] for o in scene.objects if o.get('planDoorMotion') is not None)
    exported_hinges=Counter()
    for node in gltf['nodes']:
        props=node.get('extras',{})
        if 'planDoorMotion' not in props:continue
        key=props['planDoorKey']
        exported_hinges[key]+=1
        children=[gltf['nodes'][i] for i in node.get('children',[])]
        assert any('mesh' in c and c.get('extras',{}).get('planDoorKey')==key for c in children),key
    assert exported_hinges==authoring_hinges,(exported_hinges,authoring_hinges)
sys.path.insert(0, str(Path(__file__).resolve().parent))
from patrol_uncertainty import records
expected_notes={item['id']:item for item in records()}
mark_role='uncertainty_annotation'
blender_notes=[o for o in scene.objects if o.get('component_role')==mark_role]
export_notes=[n['extras'] for n in gltf['nodes'] if n.get('extras',{}).get('component_role')==mark_role]
for notes in (blender_notes,export_notes):
    assert len(notes)==len(expected_notes)
    assert {n['annotation_id'] for n in notes}==set(expected_notes)
    for note in notes:
        item=expected_notes[note['annotation_id']]
        assert note['annotation_status']==item['status'] and note['annotation_detail']==item['detail']
        assert json.loads(note['annotation_sources'])==item['sources']
assert sum(1 for o in scene.objects if o.get('character_name')=='동그래')==1
g_roots={node.get('extras',{}).get('campus_id'):node for node in gltf['nodes'] if node.get('extras',{}).get('campus_id')}
assert set(g_roots)==expected, set(g_roots)^expected
assert not gltf.get('cameras')
assert all('uri' not in im for im in gltf.get('images',[]))
print(json.dumps({'objects_by_root':counts,'glb_sha256':hashlib.sha256(blob).hexdigest(),
      'glb_bytes':len(blob),'planned_interiors':['HQ','LIB'],'floorplan_floors':sorted(registered),
      'playable_interiors':len(registered),'metric_units':True},ensure_ascii=False),flush=True)
