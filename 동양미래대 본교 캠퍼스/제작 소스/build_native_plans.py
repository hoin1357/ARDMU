"""Install the registered walking-floor meshes and retained survey details in Blender.

node viewer/export_plan_models.cjs WORK
python build_native_plans.py ORIGINAL.blend WORK OUTPUT
Python must have bpy. The original file is only read; OUTPUT receives campus.blend/glb.
"""
import argparse
from collections import Counter
import json
import math
from pathlib import Path
import re
import sys

import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_campus import export
from native_open_doors import bake_survey_doors
from native_plan_apertures import open_plan_entrance_shells
from native_facade_doors import apply_exterior_door_banks
from native_opaque_glass import make_architectural_glass_opaque, validate_glb_glass
from native_terrace import apply_terrace
from native_hq4_apron import apply_hq4_apron
from native_h8_film import apply_h8_film
from native_h8_west_court import apply_h8_west_court
from native_campus_trees import apply_campus_trees
from survey_north_repairs import apply_zone5_routes
from facade_7 import join_entrance_canopy
from street_gate_approaches import seat_south_gate_jamb

OWNERS = {'1h': 'HQ', 'lib': 'LIB', '3h': 'H3', '4h': 'H4', '6h': 'H6'}
ARCHIVE = '이전 실내 · 사진 및 영상 원본'


def pose(position, angle=0):
    return Matrix.Translation(Vector(position)) @ Matrix.Rotation(angle, 4, 'Z')


def best_root(roots, floor_id):
    return roots[OWNERS[floor_id.split('-')[0]]]


def reparent(obj, parent, world):
    obj.parent = parent
    obj.matrix_parent_inverse = Matrix.Identity(4)
    obj.matrix_world = world


def archive_collection():
    archive = bpy.data.collections.get(ARCHIVE)
    if archive is None:
        archive = bpy.data.collections.new(ARCHIVE)
        bpy.context.scene.collection.children.link(archive)
    anchor = next((o for o in archive.objects if o.get('plan_source_archive')), None)
    if anchor is None:
        anchor = bpy.data.objects.new('도면 적용 전 · 원본', None)
        archive.objects.link(anchor)
        anchor['plan_source_archive'] = True
    return archive, anchor


def in_collection(obj, collection):
    if collection not in obj.users_collection:
        collection.objects.link(obj)
    for old in list(obj.users_collection):
        if old != collection:
            old.objects.unlink(obj)


def transfer_matrix(spec):
    scale = Matrix.Diagonal(Vector((*spec.get('scale', (1, 1, 1)), 1)))
    return pose(spec['to'], math.radians(spec.get('turn', 0))) @ scale @ pose(spec['from']).inverted()


def matcher(spec):
    return re.compile(spec['pattern'], re.I if 'i' in spec.get('flags','') else 0).search


def cropped_mesh(source, source_space, box):
    # These video-study meshes share a material across several objects. Select entire
    # surveyed polygons so their existing UV maps, normals and face materials survive.
    bm = bmesh.new()
    try:
        bm.from_mesh(source.data)
        outside = []
        for face in bm.faces:
            center = source_space @ face.calc_center_median()
            if any(not box[i] <= center[i] <= box[i + 3] for i in range(3)):
                outside.append(face)
        if len(outside) == len(bm.faces):
            return None
        bmesh.ops.delete(bm, geom=outside, context='FACES')
        mesh = source.data.copy()
        bm.to_mesh(mesh)
        mesh.update()
        return mesh
    finally:
        bm.free()


def detail_copy(obj, owner, floor_id, target, transform, source_inverse, detail):
    world = obj.matrix_world.copy()
    if 'box' in detail:
        mesh = cropped_mesh(obj, source_inverse @ world, detail['box'])
        if mesh is None:
            return False
    else:
        mesh = obj.data.copy()
    # A turned corridor scaled along its old axes can produce shear. Store that
    # directly in the vertices rather than losing it to object TRS decomposition.
    mesh.transform(target.inverted() @ transform @ world)
    mesh.update()
    copy = obj.copy()
    copy.data = mesh
    owner.users_collection[0].objects.link(copy)
    reparent(copy, owner, target)
    for key in ('survey_plan', 'campus_room'):
        if key in copy:
            del copy[key]
    copy.name = floor_id + ' · ' + obj.name
    copy['campus_plan_photo'] = floor_id
    return True


def archive_studies(roots, floors, archive, anchor):
    count = Counter()
    studies = [o for o in bpy.context.scene.objects if o.get('campus_room') in floors]
    for study in studies:
        floor_id = study['campus_room']
        floor = floors[floor_id]
        owner = best_root(roots, floor_id)
        source_inverse = study.matrix_world.inverted()
        target = pose(floor['origin'], floor['angle'])
        members = list(study.children_recursive)
        for detail in floor.get('studyDetails', []):
            transform = target @ transfer_matrix(detail) @ source_inverse
            search = matcher(detail)
            for obj in members:
                if obj.type == 'MESH' and search(obj.name):
                    count[floor_id] += detail_copy(obj,owner,floor_id,target,transform,source_inverse,detail)
        world = study.matrix_world.copy()
        reparent(study, anchor, world)
        for obj in [study, *members]:
            in_collection(obj, archive)
    return count


def archive_surveys(roots, floors, archive, anchor):
    count = Counter()
    objects = list(bpy.context.scene.objects)
    for floor_id, floor in floors.items():
        previous = floor.get('previous')
        if not previous:
            continue
        owner = best_root(roots, floor_id)
        sources = [obj for obj in objects if obj.type == 'MESH' and obj.get('survey_level') == previous
                   and not obj.get('campus_plan_photo')]
        marker = next((obj for obj in sources if obj.get('survey_plan')), None)
        if marker is None:
            raise ValueError(f'Missing original survey registration {previous}')
        plan = json.loads(marker['survey_plan'])
        source_inverse = pose(plan['origin'], plan['angle']).inverted()
        target = pose(floor['origin'],floor['angle'])
        live = next((o for o in owner.children if o.get('prior_plan_anchor') == previous), None)
        if live is None:
            live = bpy.data.objects.new(previous + ' · 촬영 위치 기준', None)
            owner.users_collection[0].objects.link(live)
            live.parent = owner
            live['component_role'] = 'floor_registration_anchor'
            live['prior_plan_anchor'] = previous
        live['survey_plan'] = marker['survey_plan']
        matches = [(matcher(d), d) for d in floor['details']]
        for obj in sources:
            name = obj.get('부위',obj.name)
            for match, detail in matches:
                if match(name):
                    transform = target @ transfer_matrix(detail) @ source_inverse
                    count[floor_id] += detail_copy(obj,owner,floor_id,target,transform,source_inverse,detail)
                    break
            world = obj.matrix_world.copy()
            reparent(obj, anchor, world)
            in_collection(obj, archive)
        for obj in objects:
            if obj.parent == owner and obj.get('survey_fixture_light'):
                world = obj.matrix_world.copy()
                reparent(obj,anchor,world)
                in_collection(obj,archive)
    return count


def remove_prior_plans(floors):
    old = set()
    for obj in bpy.context.scene.objects:
        if obj.get('campus_plan_root') in floors:
            # Hinges and other empty parents also belong to the drawing.
            old.update(obj.children_recursive)
            old.add(obj)
        elif obj.get('campus_plan_photo') in floors or obj.get('campus_plan_floor') in floors:
            old.add(obj)
    for obj in old:
        bpy.data.objects.remove(obj, do_unlink=True)


def import_floors(roots, floors, glb, selected=None):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(glb), import_pack_images=True)
    imported = set(bpy.data.objects) - before
    groups = {o.get('campus_plan_root'):o for o in imported if o.get('campus_plan_root')}
    if set(groups) != set(floors):
        raise ValueError(f'Mismatched imported floors: {groups.keys()}')
    if selected:
        for fid in groups.keys() - selected:
            group = groups.pop(fid)
            discard = [*group.children_recursive, group]
            imported.difference_update(discard)
            for obj in discard:
                bpy.data.objects.remove(obj, do_unlink=True)
    bpy.context.view_layer.update()
    for fid,group in groups.items():
        owner = best_root(roots,fid)
        descendants = list(group.children_recursive)
        if len([o for o in descendants if o.type == 'MESH']) < floors[fid]['meshes']:
            raise ValueError(f'Missing editable meshes in {fid}')
        world = group.matrix_world.copy()
        reparent(group,owner,world)
        group['component_role'] = 'floor_registration_anchor'
        floor_collection = bpy.data.collections.get(group.name)
        if floor_collection is None:
            floor_collection = bpy.data.collections.new(group.name)
            owner.users_collection[0].children.link(floor_collection)
        for obj in [group,*descendants]:
            in_collection(obj,floor_collection)
            if obj.type == 'MESH':
                obj['campus_plan_floor'] = fid
                obj['component_role'] = 'drawing_floor_mesh'
        for fixture in floors[fid]['fixtures']:
            data = bpy.data.lights.new(group.name + ' · 실내 조명','AREA')
            if isinstance(fixture,dict):
                p = fixture['position']
                data.color = fixture['color']
                # Preserve the calibrated intensity ratios in Blender's area-light units.
                data.energy = 100 * fixture['candela'] / 23
                data.use_custom_distance = True
                data.cutoff_distance = fixture['reach']
            else:
                p = fixture
                data.color = (1,.93,.85)
                data.energy = 100
            data.shape = 'DISK'
            data.size = .64
            lamp = bpy.data.objects.new(data.name,data)
            floor_collection.objects.link(lamp)
            reparent(lamp,group,pose(p))
            lamp['campus_plan_floor'] = fid
        owner['room_enabled'] = True
        owner['access_mode'] = 'floorplan'
    # glTF import can create a shared empty directly above the eight registered floors.
    for obj in imported:
        if obj.type == 'EMPTY' and not obj.parent and not obj.children and not obj.get('campus_plan_root'):
            bpy.data.objects.remove(obj, do_unlink=True)


def check_floor_bounds(floors):
    bounds = {fid: [np.full(3,np.inf),np.full(3,-np.inf)] for fid in floors}
    for obj in bpy.context.scene.objects:
        fid = obj.get('campus_plan_floor')
        if fid not in bounds or obj.type != 'MESH':
            continue
        points = np.empty(len(obj.data.vertices) * 3, np.float32)
        obj.data.vertices.foreach_get('co',points)
        mat = np.array(obj.matrix_world)
        points = points.reshape((-1,3)) @ mat[:3,:3].T + mat[:3,3]
        three = np.stack((points[:,0],points[:,2],-points[:,1]),axis=1)
        bounds[fid][0] = np.minimum(bounds[fid][0],three.min(axis=0))
        bounds[fid][1] = np.maximum(bounds[fid][1],three.max(axis=0))
    for fid, actual in bounds.items():
        if not np.allclose(actual,floors[fid]['bounds'],rtol=0,atol=.004):
            raise ValueError(f'{fid}: registered bounds differ between Three and Blender: {actual} vs {floors[fid]["bounds"]}')


def rebuild_survey_joins(roots):
    """Rebuild only the surveyed exterior joins on a registered campus master."""
    from h7_woodland import apply as finish_woodland
    from native_terrace import finish_west_terrace_ground
    from patrol_uncertainty import apply_zone5
    from street_gate_details import apply as rebuild_west_wall
    from survey_fieldside_repairs import apply_south_walk
    from survey_north_repairs import court_apron, refresh_hall6_wall_path
    from survey_plaza_repairs import align_courtyard_paving
    from survey_road_frontages import rebuild_west_tree_stem

    seat_south_gate_jamb(roots)
    rebuild_west_wall(roots, replace=True)
    rebuild_west_tree_stem(roots)
    finish_west_terrace_ground(roots)
    court_apron(roots)
    finish_woodland(roots)
    align_courtyard_paving(roots)
    refresh_hall6_wall_path(roots)
    apply_south_walk(roots, landing_only=True)
    apply_zone5(roots)


def build(original, work, output, hall8_only=False, floor_ids=None, zone5_only=False, survey_joins_only=False):
    output.mkdir(exist_ok=True, parents=True)
    if original.resolve() == (output/'campus.blend').resolve():
        raise ValueError('Output must be separate from the original')
    floors = json.loads((work/'plans.json').read_text(encoding='utf-8'))
    if len(floors) != 8:
        raise ValueError('Expected eight verified floors')
    bpy.ops.wm.open_mainfile(filepath=str(original.resolve()))
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    roots = {o.get('campus_id'):o for o in scene.objects if not o.parent and o.get('campus_id')}
    if survey_joins_only:
        registered = {o.get('campus_plan_root') for o in scene.objects if o.get('campus_plan_root')}
        if registered != set(floors):
            raise ValueError('Surveyed exterior joins require the registered eight-floor master')
        rebuild_survey_joins(roots)
        bpy.context.view_layer.update()
        check_floor_bounds(floors)
        bpy.ops.wm.save_as_mainfile(filepath=str((output/'campus.blend').resolve()),compress=True,relative_remap=False)
        export(roots,output)
        validate_glb_glass(output/'campus.glb')
        print('SURVEYED_EXTERIOR_JOINS_BUILD', flush=True)
        return
    if zone5_only:
        registered = {o.get('campus_plan_root') for o in scene.objects if o.get('campus_plan_root')}
        if registered != set(floors):
            raise ValueError('The outdoor rebuild requires a master with all eight registered floors')
        from native_terrace import refresh_terrace_geometry
        from patrol_uncertainty import apply_zone5
        refresh_terrace_geometry(roots, work/'plans.glb')
        terrace = apply_terrace(roots, floors)
        routes = apply_zone5_routes(roots)
        trees = apply_campus_trees(roots)
        jamb = seat_south_gate_jamb(roots)
        canopy = join_entrance_canopy(roots)
        apply_zone5(roots)
        bpy.context.view_layer.update()
        check_floor_bounds(floors)
        bpy.ops.wm.save_as_mainfile(filepath=str((output/'campus.blend').resolve()),compress=True,relative_remap=False)
        export(roots,output)
        validate_glb_glass(output/'campus.glb')
        print('ZONE5_OUTDOOR_BUILD', json.dumps(dict(terrace=terrace,trees=trees,routes=routes,
              south_jamb=jamb,h7_canopy=canopy), ensure_ascii=False), flush=True)
        return
    if hall8_only:
        if not roots['H8'].get('h8_film_lobby') or not any(o.get('campus_plan_root') for o in scene.objects):
            raise ValueError('The scoped build requires a registered campus master')
        apply_h8_film(roots)
        apply_h8_west_court(roots)
        apply_exterior_door_banks(roots,floors,only={'h6-east'})
        bpy.context.view_layer.update()
        check_floor_bounds(floors)
        bpy.ops.wm.save_as_mainfile(filepath=str((output/'campus.blend').resolve()),compress=True,relative_remap=False)
        export(roots,output)
        validate_glb_glass(output/'campus.glb')
        print('HALL8_REGISTERED_BUILD',flush=True)
        return
    if floor_ids:
        selected = set(floor_ids)
        registered = {obj.get('campus_plan_root') for obj in scene.objects if obj.get('campus_plan_root')}
        if registered != set(floors) or not selected <= registered:
            raise ValueError(f'Cannot replace {selected} on master with floor registrations {registered}')
        specs = {fid: floors[fid] for fid in selected}
        remove_prior_plans(specs)
        archive, anchor = archive_collection()
        archive.hide_viewport = False
        bpy.context.view_layer.update()
        surveys = archive_surveys(roots, specs, archive, anchor)
        studies = archive_studies(roots, specs, archive, anchor)
        archive.hide_viewport = True
        import_floors(roots, floors, work/'plans.glb', selected)
        make_architectural_glass_opaque(obj for obj in scene.objects
            if obj.get('campus_plan_floor') in selected or obj.get('campus_plan_photo') in selected)
        if {'lib-1f', '1h-1f'} <= selected:
            from patrol_uncertainty import apply_zone2
            apply_zone2(roots)
        if {'lib-4f', '1h-4f'} <= selected:
            from patrol_uncertainty import apply_zone3
            apply_zone3(roots)
        from patrol_uncertainty import apply_zone4
        apply_zone4(roots, specs)
        bpy.context.view_layer.update()
        check_floor_bounds(specs)
        bpy.ops.outliner.orphans_purge(do_recursive=True)
        bpy.ops.wm.save_as_mainfile(filepath=str((output/'campus.blend').resolve()),compress=True,relative_remap=False)
        export(roots,output)
        validate_glb_glass(output/'campus.glb')
        print('REGISTERED_FLOORS_BUILD', sorted(selected), dict(surveys), dict(studies), flush=True)
        return
    remove_prior_plans(floors)
    archive, anchor = archive_collection()
    archive.hide_viewport = False
    bpy.context.view_layer.update()
    hall8 = apply_h8_film(roots)
    west_court = apply_h8_west_court(roots)
    doors = bake_survey_doors(scene.objects)
    apertures = open_plan_entrance_shells(roots, floors)
    facade_doors = apply_exterior_door_banks(roots, floors)
    surveys = archive_surveys(roots,floors,archive,anchor)
    studies = archive_studies(roots,floors,archive,anchor)
    archive.hide_render = True
    archive.hide_viewport = True
    import_floors(roots,floors,work/'plans.glb')
    terraces = {'street':apply_terrace(roots,floors), 'plaza':apply_hq4_apron(roots,floors)}
    routes = apply_zone5_routes(roots)
    trees = apply_campus_trees(roots)
    seat_south_gate_jamb(roots)
    join_entrance_canopy(roots)
    glass = make_architectural_glass_opaque(scene.objects)
    from patrol_uncertainty import apply_zone2, apply_zone3, apply_zone4, apply_zone5
    apply_zone2(roots)
    apply_zone3(roots)
    apply_zone4(roots, floors)
    apply_zone5(roots)
    # Cutting the old facade to expose a doorway can consume an entire handle.
    for obj in list(scene.objects):
        if obj.type == 'MESH' and not obj.children and not obj.data.vertices and not obj.data.polygons:
            bpy.data.objects.remove(obj, do_unlink=True)
    bpy.context.view_layer.update()
    check_floor_bounds(floors)
    scene['정밀 도면 적용 층'] = ', '.join(x['name'] for x in floors.values())
    guide = bpy.data.texts.get('전체 캠퍼스 · 편집 안내')
    if guide:
        guide.clear()
        guide.write('동양미래대학교 본교 캠퍼스의 길이 단위는 미터입니다.\n'
                    '건물 아래 층 이름과 ‘도면’이 붙은 모음에서 벽, 창, 가구, 표지와 실내 조명을 편집할 수 있습니다.\n'
                    '정밀 도면 적용 층: ' + scene['정밀 도면 적용 층'] + '\n'
                    '사진·영상에서 옮긴 가구와 설비는 campus_plan_photo 속성으로 해당 층을 찾을 수 있습니다.\n'
                    '이전 사진 및 영상 모형은 ‘' + ARCHIVE + '’ 모음에 보관했습니다.\n')
    # Clean only orphaned datablocks when rebuilding an already revised model.
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    bpy.ops.wm.save_as_mainfile(filepath=str((output/'campus.blend').resolve()),compress=True,relative_remap=False)
    export(roots,output)
    validate_glb_glass(output/'campus.glb')
    print('NATIVE_PLAN_BUILD',json.dumps(dict(doors=doors,apertures=apertures,facadeDoors=facade_doors,
        hall8=hall8,westCourt=west_court,glass=glass,terraces=terraces,trees=trees,routes=routes,
        surveyMeshes=surveys,studyMeshes=studies),
        ensure_ascii=False,default=str))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('original','work','output'):
        parser.add_argument(name,type=Path)
    scope = parser.add_mutually_exclusive_group()
    scope.add_argument("--hall8-only", action="store_true", help="Rebuild Hall 8 and the verified east field entrance on a registered master")
    scope.add_argument("--zone5-only", action="store_true", help="Refresh the surveyed outdoor trees, terrace and Hall 7 approaches on a registered master")
    scope.add_argument("--survey-joins-only", action="store_true", help="Refresh the surveyed ground, wall and stair joins on a registered master")
    scope.add_argument("--floors", nargs="+", help="Replace only these registered floor interiors on an existing campus master")
    args = parser.parse_args()
    build(args.original,args.work,args.output,args.hall8_only,args.floors,args.zone5_only,args.survey_joins_only)
