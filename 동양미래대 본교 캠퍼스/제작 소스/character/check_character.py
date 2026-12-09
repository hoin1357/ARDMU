from pathlib import Path
import json
import math
import struct
import sys
import bpy
from mathutils import Vector


folder=Path(__file__).resolve().parent
blob=(folder/'donggrae.glb').read_bytes()
assert blob[:4]==b'glTF' and struct.unpack_from('<II',blob,4)==(2,len(blob))
length=struct.unpack_from('<I',blob,12)[0]
doc=json.loads(blob[20:20+length])
assert [(a['name'],len(a['channels'])) for a in doc['animations']]==[('Idle',4),('Walk',7),('Jump',6)]
assert len(doc.get('images',[]))>=9
assert all(i.get('bufferView') is not None and 'uri' not in i for i in doc['images'])
for name in ('상의','옷단','청남색'):
    material=next(m for m in doc['materials'] if m['name']==name)
    assert 'normalTexture' in material and 'metallicRoughnessTexture' in material['pbrMetallicRoughness']
assert all('uri' not in b for b in doc['buffers'])
assert len(doc['scenes'][0]['nodes'])==1
assert doc['nodes'][doc['scenes'][0]['nodes'][0]]['name']=='Donggrae'
bpy.ops.wm.open_mainfile(filepath=str(folder/'donggrae.blend'))
assert all(i.packed_file for i in bpy.data.images if i.source=='FILE' and i.users>0)
coll=bpy.data.collections['동그래']
root=bpy.data.objects['Donggrae']
assert all(obj==root or obj in root.children_recursive for obj in coll.all_objects)
for node in ['Head','Body','Arm.L','Arm.R','Leg.L','Leg.R']:
    ob=bpy.data.objects[node]
    assert {t.name for t in ob.animation_data.nla_tracks}=={'Idle','Walk','Jump'}
bpy.context.scene.frame_set(1)
feet=[]
for ob in coll.all_objects:
    if ob.type=='MESH':
        assert not ob.data.validate(verbose=False,clean_customdata=False),ob.name
        assert all(math.isfinite(v) for vert in ob.data.vertices for v in vert.co)
        feet.extend(ob.matrix_world@p.co for p in ob.data.vertices)
low=[min(p[i] for p in feet) for i in range(3)]
high=[max(p[i] for p in feet) for i in range(3)]
assert abs(low[2])<.002 and 1.48<high[2]<1.52,(low,high)
scene=bpy.context.scene
scene.frame_set(65)
left=bpy.data.objects['Leg.L'].rotation_euler.x
right=bpy.data.objects['Leg.R'].rotation_euler.x
assert left>0.46 and right<-.46,(left,right)
scene.frame_set(105)
assert abs(bpy.data.objects['Arm.L'].rotation_euler.y)>.8
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(folder/'donggrae.glb'))
assert len([a for a in bpy.data.actions if a.name.startswith('Walk')])>0
print('Verified',len(doc['meshes']),'meshes; 3 native and 3 embedded clips; walk and jump samples; valid dimensions',low,high,flush=True)
