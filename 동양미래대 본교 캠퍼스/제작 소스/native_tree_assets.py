"""Load reusable, ground-rooted tree meshes for the campus Blender assembly."""
from collections import defaultdict
from pathlib import Path
import struct
import tempfile
import zlib

import bmesh
import bpy


ASSETS = Path(__file__).resolve().parent / 'tree_assets' / 'open'
# Keep whole sprays of autumn leaves. Bark, fork positions and branches always
# come from the original mesh, even on the almost bare November trees.
STYLES = {
    'oak-tree': ('oak-tree', .82, None),
    'bare-oak': ('oak-tree', .06, None),
    'autumn-maple': ('autumn-maple', .44, 'rust'),
    'amber-maple': ('autumn-maple', .42, 'gold'),
    'winter-maple': ('autumn-maple', .06, 'rust'),
    'birch-tree': ('birch-tree', 1, None),
    'street-small-02': ('tree-small-02-autumn', 1, None),
    'verge-winter-maple': ('autumn-maple', 0., None),
}

_sources = {}
_styles = {}
_materials = {}


def _part(object_name, material):
    name = object_name.lower()
    if 'fallen' in name or 'mulch' in name or 'mulch' in material.name.lower():
        return None
    bsdf = next((n for n in material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if bsdf and bsdf.inputs['Alpha'].is_linked:
        return 'leaves'
    if any(word in name or word in material.name.lower() for word in ('stake', 'batten', 'tie')):
        return 'stakes'
    return 'trunk'


def _read_source(source):
    if source in _sources:
        return _sources[source]
    before = {o.as_pointer() for o in bpy.data.objects}
    selected = tuple(bpy.context.selected_objects)
    active = bpy.context.view_layer.objects.active
    bpy.ops.import_scene.gltf(filepath=str(ASSETS / (source + '.glb')), import_pack_images=True)
    new_objects = [o for o in bpy.data.objects if o.as_pointer() not in before]
    bpy.context.view_layer.update()
    parts = []
    imported_meshes = set()
    for obj in new_objects:
        if obj.type != 'MESH':
            continue
        original = obj.data
        imported_meshes.add(original)
        kinds = [_part(obj.name, mat) for mat in original.materials]
        for kind in dict.fromkeys(kinds):
            if kind is None:
                continue
            mesh = original.copy()
            mesh.transform(obj.matrix_world)
            if any(value != kind for value in kinds):
                bm = bmesh.new()
                bm.from_mesh(mesh)
                discard = [f for f in bm.faces if kinds[f.material_index] != kind]
                bmesh.ops.delete(bm, geom=discard, context='FACES')
                bm.to_mesh(mesh)
                bm.free()
            # Compact material indices after splitting the scan's mixed trunk
            # and cutout canopy mesh. UVs and vertex colours stay on the loops.
            used = sorted({f.material_index for f in mesh.polygons})
            if not used:
                bpy.data.meshes.remove(mesh)
                continue
            if len(used) != len(mesh.materials):
                slots = [mesh.materials[i] for i in used]
                mapping = {old: new for new, old in enumerate(used)}
                indices = [mapping[f.material_index] for f in mesh.polygons]
                mesh.materials.clear()
                for mat in slots:
                    mesh.materials.append(mat)
                mesh.polygons.foreach_set('material_index', indices)
            mesh.name = source + ' · ' + kind
            parts.append((kind, mesh))
    for obj in new_objects:
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in imported_meshes:
        if not mesh.users:
            bpy.data.meshes.remove(mesh)
    for obj in selected:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = active
    _sources[source] = parts
    return parts


def _thin_leaf_sprays(mesh, keep):
    """Keep both sides of a sheet, including UV-split duplicate vertices."""
    bm = bmesh.new()
    bm.from_mesh(mesh)
    groups = set(bm.verts)
    discard = []
    while groups:
        v = groups.pop()
        island = [v]
        for vertex in island:
            for edge in vertex.link_edges:
                other = edge.other_vert(vertex)
                if other in groups:
                    groups.remove(other)
                    island.append(other)
        points = sorted({tuple(round(x * 1000) for x in v.co) for v in island})
        key = b''.join(struct.pack('<iii', *p) for p in points)
        if zlib.crc32(key) / 2**32 >= keep:
            discard.extend(island)
    bmesh.ops.delete(bm, geom=discard, context='VERTS')
    bm.to_mesh(mesh)
    bm.free()


def _autumn_atlas(original, tone):
    # The original Vinish leaf atlas is indexed PNG. Editing only its palette
    # preserves tRNS, UV coordinates and all details of the original cutout.
    src = bytes(original.packed_file.data)
    if not src.startswith(b'\x89PNG\r\n\x1a\n') or src[25] != 3:
        raise ValueError('Expected an indexed, packed maple leaf texture: ' + original.name)
    out = bytearray(src[:8])
    at = 8
    while at < len(src):
        size = int.from_bytes(src[at:at + 4], 'big')
        typ = src[at + 4:at + 8]
        data = src[at + 8:at + 8 + size]
        if typ == b'PLTE':
            palette = bytearray()
            for i in range(0, size, 3):
                r, g, b = data[i:i + 3]
                lum = .299*r + .587*g + .114*b
                target = (1.13*lum+4, .80*lum+9, .69*lum+10) if tone == 'rust' else (1.10*lum+10, .98*lum+10, .71*lum+9)
                blend = .37 if tone == 'rust' else .15
                palette.extend(max(0, min(255, round(c*blend + t*(1-blend)))) for c, t in zip((r, g, b), target))
            data = bytes(palette)
        out.extend(struct.pack('>I', len(data)) + typ + data + struct.pack('>I', zlib.crc32(typ+data)))
        at += size + 12
    with tempfile.TemporaryDirectory() as directory:
        filename = Path(directory) / (original.name + '-' + tone + '.png')
        filename.write_bytes(out)
        image = bpy.data.images.load(str(filename), check_existing=False)
        image.pack()
        image.filepath = '//' + filename.name
    return image


def _leaf_material(material, tone):
    key = (material.as_pointer(), tone)
    if key not in _materials:
        mat = material.copy()
        mat.name = '수목 · 잎 · ' + material.name + (' · ' + tone if tone else '')
        mat.use_backface_culling = False
        if tone:
            bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            tex = bsdf.inputs['Base Color'].links[0].from_node
            tex.image = _autumn_atlas(tex.image, tone)
        _materials[key] = mat
    return _materials[key]


def load_tree_parts(style):
    """Return (trunk/leaves/stakes, Blender mesh) pairs in metres, with Z up."""
    if style not in _styles:
        source, keep, tone = STYLES[style]
        parts = []
        for part, base in _read_source(source):
            mesh = base
            if style == 'verge-winter-maple' and part == 'trunk':
                # The filmed stem at 8.8 s is narrow below its first fork.
                # Keep the continuous bark and twig topology; narrow the large
                # ornamental root flare on a private copy of this one tree.
                import numpy as np
                mesh = base.copy()
                mesh.name = '테라스 담 밖 낙엽수 · 줄기와 잔가지'
                xyz = np.empty(len(mesh.vertices)*3, dtype='f4')
                mesh.vertices.foreach_get('co', xyz)
                points = xyz.reshape(-1, 3)
                height = (points[:, 2]-points[:, 2].min()) / np.ptp(points[:, 2])
                stem = points[(height >= .1) & (height <= .2), :2]
                center = (stem.min(axis=0) + stem.max(axis=0)) * .5
                scale = np.interp(height, (0., .07, .24, .60), (.15, .40, .42, 1.))
                points[:, :2] = center + (points[:, :2]-center)*scale[:, None]
                mesh.vertices.foreach_set('co', xyz)
                mesh.update()
            if part == 'leaves':
                if keep == 0:
                    continue
                mesh = base.copy()
                mesh.name = style + ' · 잎'
                if keep < 1:
                    _thin_leaf_sprays(mesh, keep)
                for i, mat in enumerate(mesh.materials):
                    mesh.materials[i] = _leaf_material(mat, tone)
            parts.append((part, mesh))
        _styles[style] = parts
    return _styles[style]
