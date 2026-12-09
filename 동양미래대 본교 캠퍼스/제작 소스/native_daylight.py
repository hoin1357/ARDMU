"""Outdoor lighting for the editable campus. The model stays in its surveyed coordinate frame."""
import math
import bpy
from mathutils import Vector


def apply(scene):
    world=scene.world
    world.use_nodes=True
    nodes=world.node_tree.nodes
    bg=next(n for n in nodes if n.type=='BACKGROUND')
    sky=nodes.get('구로 캠퍼스 · 낮 하늘') or nodes.new('ShaderNodeTexSky')
    sky.name='구로 캠퍼스 · 낮 하늘'
    sky.sky_type='NISHITA'
    sky.sun_disc=False
    sky.sun_elevation=math.radians(52)
    sky.sun_rotation=math.radians(229)
    sky.air_density=1.05
    sky.dust_density=1.1
    world.node_tree.links.new(sky.outputs[0],bg.inputs[0])
    bg.inputs[1].default_value=.20
    for obj in scene.objects:
        if obj.type!='LIGHT':
            continue
        if obj.data.type=='AREA':
            obj.data.energy=0
        elif obj.data.type=='SUN':
            obj.data.energy=2.15
            obj.data.angle=math.radians(1.8)
            obj.rotation_euler=(-Vector((-.58,-.57,1))).to_track_quat('-Z','Y').to_euler()
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                shading=area.spaces.active.shading
                shading.type='MATERIAL'
                shading.use_scene_lights=True
                shading.use_scene_world=True
    scene['야외 채광']='그늘과 햇빛에서 재질을 확인할 수 있도록 설정한 낮 하늘. 특정 날짜·시각은 미확인.'
