"""Bake entrance and interior door poses in the editable campus and its glTF export."""
import json
from math import radians

import bpy
from mathutils import Matrix, Vector
from native_plaza_doors import prepare_plaza_leaf


def _swing(pivot, angle):
    return Matrix.Translation(pivot) @ Matrix.Rotation(angle, 4, 'Z') @ Matrix.Translation(-pivot)


def _survey_pose(obj):
    # Stored portal data uses glTF Y up. Blender's up is Z, +Y points to glTF -Z.
    x, height, south = obj['survey_door_pivot']
    pivot = Vector((x, -south, height))
    motion = _swing(pivot, obj.get('survey_door_angle', 0.0))
    slide = obj.get('survey_door_slide')
    if slide is not None:
        motion = Matrix.Translation((slide[0], -slide[-1], 0.0)) @ motion
    return motion


def survey_door_states(plan):
    """Start each hinged/sliding bank closed; a passage has no movable leaf."""
    for collection in ('doors', 'interiorDoors'):
        for door in plan.get(collection, []):
            yield door, door.get('mode') == 'passage'


def bake_survey_doors(objects):
    counts = dict(survey_open=0, survey_closed=0, plaza=0, rear=0, plans=0)
    desired = {}
    bpy.context.view_layer.update()
    for obj in objects:
        serialized = obj.get('survey_plan')
        if not serialized:
            continue
        plan = json.loads(serialized)
        changed = False
        for door, opened in survey_door_states(plan):
            key = door.get('key')
            if key and desired.setdefault(key, opened) != opened:
                raise ValueError(f'Conflicting door poses: {key}')
            if door.get('opened') is not opened:
                door['opened'] = opened
                changed = True
        if changed:
            obj['survey_plan'] = json.dumps(plan, ensure_ascii=False, separators=(',', ':'))
            counts['plans'] += 1

    for obj in objects:
        if prepare_plaza_leaf(obj):
            counts['plaza'] += 1
            continue
        if obj.get('survey_door_leaf') is not None:
            key = obj['survey_door_key']
            opened = False if obj.get('survey_facade_frame') is not None else desired[key]
            tag = 'survey_door_baked_open'
            if bool(obj.get(tag)) != opened:
                motion = _survey_pose(obj)
                obj.matrix_world = (motion if opened else motion.inverted()) @ obj.matrix_world
            obj[tag] = opened
            counts['survey_open' if opened else 'survey_closed'] += 1
            continue
        elif obj.get('rear_pedestrian_leaf'):
            tag, kind = 'rear_gate_baked_open', 'rear'
            if obj.get(tag):
                continue
            motion = _swing(obj.matrix_world.translation, radians(obj['rear_open_degrees']))
        else:
            continue
        obj.matrix_world = motion @ obj.matrix_world
        obj[tag] = True
        counts[kind] += 1
    bpy.context.view_layer.update()
    return counts
