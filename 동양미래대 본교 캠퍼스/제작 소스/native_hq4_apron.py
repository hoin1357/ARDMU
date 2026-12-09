"""Upper plaza paving sampled in walk photos 26–29, in surveyed Blender metres."""

import json
from pathlib import Path
from random import Random
from tempfile import TemporaryDirectory

import bmesh
import bpy
import numpy as np
from mathutils import Vector

from native_hq4_banner import add_hq4_banner
from pine_pads import model as sculpted_pine
from survey_hq_plaza_fixtures import png_rgb
from survey_views import VIEWS
from tree_detail import TreeMesh, material as tree_material
from trees_faculty import child


# Native facade, three tread fronts, then the open plaza. The short approach
# strips cross the band beside the coping, as seen at the parking canopy.
LANDING = (51.760, 62.403)
TREAD_FRONTS = (30.454, 30.786, 31.118)
APRON = (11.7, 65.1, 27.3, 40.5)
EAST_WALK = (51.9, 65.1, 40.5, 50.7)
STONE_BANDS = (
    (16.5, 62.1, 33.96, 34.26),
    (19.423, 19.723, 28.0, 34.26),
    (55.692, 55.992, 31.418, 34.26),
    (40.22, 40.52, 33.51, 34.26),
    (46.40, 47.00, 33.96, 40.50),
)
WARNING = (*LANDING, 31.118, 31.418)


def tile_pixels(color, dotted=False):
    # A 1.2 m repeat contains sixteen 30 cm granite squares. The boundaries
    # have the same grain and thickness across every repeat and material.
    size = 384
    y, x = np.indices((size, size))
    tile = size // 4
    rng = np.random.default_rng(285)
    cell = rng.normal(0, 4, (4, 4))[y // tile, x // tile]
    grain = rng.normal(0, 6 if not dotted else 3, x.shape)
    inclusions = rng.uniform(0, 1, x.shape)
    grain += np.where(inclusions < .022, -18, np.where(inclusions > .98, 18, 0))
    seam = np.minimum(np.minimum(x % tile, tile - 1 - x % tile),
                      np.minimum(y % tile, tile - 1 - y % tile))
    surface = cell + grain - np.where(seam == 0, 39, np.where(seam == 1, 11, 0))
    if dotted:
        # Studs catch a light edge against the darker amber body of the tile.
        spacing = tile / 6
        dx = (x % tile + .5) % spacing - spacing / 2
        dy = (y % tile + .5) % spacing - spacing / 2
        rise = np.clip(1 - (dx*dx + dy*dy) / 18.0, 0, 1)
        surface += rise * (14 - 3*(dx + dy))
    return np.clip(np.asarray(color)[None, None, :] + surface[:, :, None], 0, 255).astype(np.uint8)


def material(label, color, folder, pattern=True, dotted=False):
    name = '광장 현관 · ' + label
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    rgb = tuple(((c / 255 + .055) / 1.055) ** 2.4 for c in color)
    mat.diffuse_color = (*rgb, 1)
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*rgb, 1)
    bsdf.inputs['Roughness'].default_value = .83 if dotted else .67
    if pattern:
        path = folder / (label + '.png')
        png_rgb(path, tile_pixels(color, dotted))
        tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(str(path), check_existing=False)
        tex.image.pack()
        mat.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    return mat


def inside(x, y, rect):
    return rect[0] <= x <= rect[1] and rect[2] <= y <= rect[3]


def eligible(face, stairs):
    coords = [v.co for v in face.verts]
    z = [p.z for p in coords]
    if max(z) - min(z) > .0008:
        return False
    if stairs:
        return min(z) > 13.
    if not 12.915 < min(z) < 12.925:
        return False
    x, y = [p.x for p in coords], [p.y for p in coords]
    return any(min(x) < r and max(x) > l and min(y) < t and max(y) > b
               for l, r, b, t in (APRON, EAST_WALK))


def divide(bm, axis, positions, stairs):
    normal = [0., 0., 0.]
    normal[axis] = 1.
    for value in sorted(set(positions)):
        point = [0., 0., 0.]
        point[axis] = value
        # Keep distant slope ngons out of a bisection; even a redundant vertex
        # on one of those can change the diagonal used by native glTF export.
        faces = [f for f in bm.faces if eligible(f, stairs) and
                 min(v.co[axis] for v in f.verts) < value and max(v.co[axis] for v in f.verts) > value]
        if faces:
            edges = {e for f in faces for e in f.edges}
            verts = {v for f in faces for v in f.verts}
            bmesh.ops.bisect_plane(
                bm, geom=[*verts, *edges, *faces],
                dist=.00001, plane_co=Vector(point), plane_no=Vector(normal))


def apply_material_cuts(obj, materials, stairs=False):
    bm = bmesh.new()
    try:
        bm.from_mesh(obj.data)
        world = obj.matrix_world.copy()
        bm.transform(world)
        if stairs:
            divide(bm, 1, [y - .034 for y in TREAD_FRONTS], True)
        else:
            rectangles = (APRON, EAST_WALK, WARNING, *STONE_BANDS)
            divide(bm, 0, [x for rect in rectangles for x in rect[:2]], False)
            divide(bm, 1, [y for rect in rectangles for y in rect[2:]], False)
        bm.normal_update()
        indices = {}
        for key, mat in materials.items():
            idx = obj.data.materials.find(mat.name)
            if idx < 0:
                obj.data.materials.append(mat)
                idx = len(obj.data.materials) - 1
            indices[key] = idx
        uv = bm.loops.layers.uv.active or bm.loops.layers.uv.verify()
        counts = {}
        for face in bm.faces:
            x, y, z = face.calc_center_median()
            if abs(face.normal.z) < .99:
                continue
            if stairs:
                if z < 13 or not any(0 <= edge - y <= .0345 for edge in TREAD_FRONTS):
                    continue
                key = 'edge'
            else:
                if not 12.85 < z < 13.00 or not (inside(x, y, APRON) or inside(x, y, EAST_WALK)):
                    continue
                key = 'stone'
                if inside(x, y, WARNING):
                    key = 'warning'
                elif any(inside(x, y, strip) for strip in STONE_BANDS):
                    key = 'band'
            face.material_index = indices[key]
            for loop in face.loops:
                p = loop.vert.co
                # World anchoring keeps joints in line across material changes.
                offset_x, offset_y = (LANDING[0], WARNING[2]) if key == 'warning' else (0, .06)
                loop[uv].uv = ((p.x - offset_x) / 1.2, (p.y - offset_y) / 1.2)
            counts[key] = counts.get(key, 0) + 1
        bm.transform(world.inverted())
        bm.to_mesh(obj.data)
        obj.data.update()
        return counts
    finally:
        bm.free()


def add_marker_pines(roots):
    """Photo 28 shows two pruned pine crowns rising behind the stone sign."""
    root = roots['LAND']
    if any(obj.get('hq4_marker_pines') for obj in root.children):
        return
    mesh = TreeMesh()
    for seed, x, y, width, height in ((282, 44.16, 30.71, 2.04, 2.42),
                                      (283, 41.90, 30.94, 1.72, 1.72)):
        center = Vector((x, y, 13.40 + height / 2))
        sculpted_pine(mesh, Random(seed), center,
                      Vector((width / 2, width * .43, height / 2)), 'layered')
    obj = child(root, '1호관 차양 옆 화단 · 석명판 뒤 전정 소나무 두 그루', Vector((43., 30.80, 13.40)))
    needles = tree_material('수목 · 전정한 바늘잎', 'needle_spray.png', True)
    mesh.replace(obj, [tree_material('수목 · 세로 결 껍질', 'bark.jpg'), needles, needles,
                       tree_material('수목 · 바늘잎 속의 촘촘한 잎송이', 'needle_pad.png', True)])
    obj['hq4_marker_pines'] = True
    obj['photo_survey'] = True
    obj['부위'] = '사진 28 · 석명판 뒤와 왼쪽의 전정 소나무'


def apply_hq4_apron(roots, floors):
    """Update only the upper library/HQ frontage and the HQ stair nosings."""
    del floors
    objects = [obj for root in roots.values() for obj in root.children_recursive if obj.type == 'MESH']
    portal = next(obj for obj in objects if obj.get('survey_level') == 'threshold1' and obj.get('survey_plan'))
    plan = json.loads(portal['survey_plan'])
    plan['views'].update({str(n): view for n, view in VIEWS['threshold1'].items()})
    portal['survey_plan'] = json.dumps(plan, ensure_ascii=False, separators=(',', ':'))
    ground = next(obj for obj in objects if obj.name.startswith('광장 둘레와 잔디 사이 보행로'))
    steps = next(obj for obj in objects if obj.name.startswith('광장 입구의 세 단 돌계단'))
    add_marker_pines(roots)
    add_hq4_banner(roots)
    if ground.get('hq4_apron_finish'):
        return {'applied': True}
    with TemporaryDirectory(prefix='dmu-upper-apron-') as temp:
        folder = Path(temp)
        stone = material('회갈색 정방 포석', (163, 156, 140), folder)
        band = material('황갈색 정방 포석', (168, 141, 118), folder)
        warning = material('점형 황색 경고블록', (205, 158, 53), folder, dotted=True)
        edge = material('황색 계단코', (203, 158, 63), folder, pattern=False)
        pavement = apply_material_cuts(ground, {'stone': stone, 'band': band, 'warning': warning})
        nosings = apply_material_cuts(steps, {'edge': edge}, stairs=True)
    if not all(pavement.get(k, 0) for k in ('stone', 'band', 'warning')) or not nosings.get('edge'):
        raise ValueError(f'Upper-apron finish failed to intersect surveyed ground: {pavement}, {nosings}')
    ground['hq4_apron_finish'] = True
    return {'pavement': pavement, 'steps': nosings}
