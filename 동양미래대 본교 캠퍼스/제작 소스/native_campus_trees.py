"""Fit licensed, leaf-masked tree meshes to the campus planting locations (metres)."""
from math import radians

import bpy
import numpy as np
from mathutils import Matrix, Vector

from h7_woodland import apply as refresh_woodland
from survey_forecourt_repairs import refresh_trees as refresh_forecourt_trees
from survey_h7_planter import refresh_pines as refresh_planter_pines
from native_tree_assets import load_tree_parts
from native_tree_sites import replace_registered_trees
from native_tree_street import add_filmed_pines, refresh_street_trees, street_trees


_STREET_PREFIXES = ('대학본부 경인로 · 연결된 수관', '도서관 경인로 · 연결된 수관')
_OLD_ENVELOPES = ('대학본부 경인로 쪽 · 이어진 수관', '도서관 경인로 쪽 · 이어진 수관')
_ORIGINALS = {'winter-maple': 'autumn-maple', 'amber-maple': 'autumn-maple',
              'bare-oak': 'oak-tree', 'street-small-02': 'tree_small_02',
              'street-winter-02': 'tree_small_02', 'verge-winter-maple': 'autumn-maple'}


def mesh_points(mesh, matrix=None):
    points = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.vertices.foreach_get('co', points)
    points = points.reshape(-1, 3)
    if matrix is not None:
        transform = np.asarray(matrix)
        points = points @ transform[:3, :3].T + transform[:3, 3]
    return points


def trunk_foot(points):
    bottom = points[:, 2].min()
    ring = points[points[:, 2] <= bottom + .025]
    mid = (ring.max(axis=0) + ring.min(axis=0)) * .5
    return Vector((float(mid[0]), float(mid[1]), float(bottom)))


def drop_mesh_object(obj):
    data = obj.data
    bpy.data.objects.remove(obj, do_unlink=True)
    if not data.users:
        bpy.data.meshes.remove(data)


def apply_campus_trees(roots):
    land = roots['LAND']
    refresh_forecourt_trees(roots)
    refresh_planter_pines(roots)
    woodland = refresh_woodland(roots)

    templates = {}
    tree_ids = []
    def place(owner, collection, zone, index, style, base, height, width, heading):
        if style not in templates:
            parts = load_tree_parts(style)
            points = np.concatenate([mesh_points(mesh) for _, mesh in parts])
            trunk = next(mesh for part, mesh in parts if part == 'trunk')
            foot = trunk_foot(mesh_points(trunk))
            span = np.ptp(points, axis=0)
            templates[style] = parts, foot, float(points[:, 2].max() - foot.z), float(max(span[:2]))
        parts, foot, source_height, source_width = templates[style]
        scale = width / source_width
        rotation = Matrix.Rotation(radians(heading), 4, 'Z')
        transform = (Matrix.Translation(Vector(base)) @ rotation
                     @ Matrix.Diagonal(Vector((scale, scale, height / source_height, 1)))
                     @ Matrix.Translation(-foot))
        instance_id = f'{zone}-{index:02d}'
        tree = bpy.data.objects.new(f'{zone} · 가로수 {index:02d}', None)
        collection.objects.link(tree)
        tree.parent = owner
        tree.matrix_parent_inverse = owner.matrix_world.inverted()
        tree.matrix_basis = transform
        tree.empty_display_size = .10
        tree['component_role'] = 'tree_placement_anchor'
        tree['tree_height_m'] = height
        tree['tree_crown_width_m'] = width
        tree['tree_base_x'], tree['tree_base_y'], tree['tree_grade_m'] = map(float, base)
        original = _ORIGINALS.get(style, style)
        for part_name, data in parts:
            obj = bpy.data.objects.new(f'{zone} {index:02d} · {part_name}', data)
            collection.objects.link(obj)
            obj.parent = tree
            obj['tree_part'] = part_name
            obj['component_role'] = 'vegetation_detail'
            obj['부위'] = f'{zone} 수목 {index} · ' + ('잎' if part_name == 'leaves' else '줄기' if part_name=='trunk' else '지주')
            obj['campus_tree_id'], obj['tree_asset'], obj['campus_tree_zone'] = instance_id, original, zone
        tree['campus_tree_id'], tree['tree_asset'], tree['campus_tree_zone'] = instance_id, original, zone
        tree['tree_style'] = style
        tree_ids.append(instance_id)
        return instance_id

    if land.get('open_tree_instances'):
        refreshed = refresh_street_trees(land, place)
        land['open_tree_instances'] = sum(
            obj.get('component_role') == 'tree_placement_anchor' for obj in bpy.context.scene.objects)
        return {'instances': land['open_tree_instances'], 'hall7_woodland': woodland,
                'street_tree_updates': refreshed}

    def replace_existing(obj, species, zone, index, companion=None):
        old = [obj] + ([companion] if companion is not None else [])
        points = mesh_points(obj.data, obj.matrix_world)
        foot = trunk_foot(points)
        if companion:
            canopy = mesh_points(companion.data, companion.matrix_world)
            points = np.concatenate([points, canopy])
        span = np.ptp(points, axis=0)
        asset_id = place(obj.parent, obj.users_collection[0], zone, index, species,
                         foot, float(span[2]), float(max(span[:2])), (index * 137.508) % 360)
        for part in old:
            drop_mesh_object(part)
        return asset_id

    replace_registered_trees(roots, replace_existing)
    for index, (zone, species, x, y, base_z, height, width, angle) in street_trees():
        place(land, land.users_collection[0], zone, index, species,
              (x, y, base_z), height, width, angle)

    # Both the old photographic sprays and the opaque orthoimage skin occupy the
    # same footprint. Removing only the sprites leaves the dark aerial triangles.
    removed = []
    for obj in list(land.children_recursive):
        if obj.type != 'MESH':
            continue
        if (obj.get('component_role') == 'continuous_canopy' and obj.name.startswith(_STREET_PREFIXES)
                or obj.get('부위') in _OLD_ENVELOPES):
            removed.append(obj.name)
            drop_mesh_object(obj)

    pine_count = add_filmed_pines(land)
    land['open_tree_instances'] = len(tree_ids)
    land['수목 원작'] = (
        'Trees and Plants by Vinish (https://vinish.dev/free-3d-models/trees), CC BY 4.0 '
        '(https://creativecommons.org/licenses/by/4.0/); Tree Small 02 by Rico Cilliers '
        '(https://polyhaven.com/a/tree_small_02), CC0. Adapted foliage, colour and scale.'
    )
    bpy.context.view_layer.update()
    return {'instances': len(tree_ids), 'variants': sorted(templates),
            'retired_canopies': removed, 'filmed_pines': pine_count,
            'hall7_woodland': woodland}
