"""Grade the Gyeongin-ro courtyard beneath the filmed D-Culture terrace."""
import json
import struct
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector

from native_plan_apertures import _grade_low_paving


# The reconstructed 1F drawing locates its street, deck, paving and east
# approach between the south edge and the library facade at plan north 7.5m.
_PLAN_BOUNDS = (6.5, 0.0, 36.5, 7.5)
_SURFACES = {
    '도서관 경인로 쪽 비탈 · 정사영상 지면',
    '1호관 남문 · 유리차양 아래까지 이어지는 포장',
    '지면 · 건물 사이 외부 마당과 보행 공간',
    '지면 · 도서관 남측 · 식재 구역',
    '모형 절단면 · 본교 대지 경계',
}


def refresh_terrace_geometry(roots, plans):
    """Replace the registered outdoor subtree, preserving the library floor around it."""
    label = 'D-Culture · 경인로 테라스'
    floor, = [obj for obj in roots['LIB'].children_recursive if obj.get('campus_plan_root') == 'lib-1f']
    old, = [obj for obj in floor.children if obj.name.startswith(label)]
    target_collection = old.users_collection[0]
    old_transform = old.matrix_basis.copy()
    # Import only this subtree. Blender must never instantiate the other seven
    # floors or resolve their material/hinge names again on the registered master.
    with Path(plans).open('rb') as file:
        header = file.read(20)
        if header[:4] != b'glTF' or header[16:20] != b'JSON':
            raise ValueError(f'Invalid registered floor export: {plans}')
        doc = json.loads(file.read(struct.unpack_from('<I', header, 12)[0]))
        binary = file.read()
    nodes = doc['nodes']
    registered, = [node for node in nodes if node.get('extras', {}).get('campus_plan_root') == 'lib-1f']
    start, = [i for i in registered['children'] if nodes[i].get('name') == label]
    selected = []

    def visit(i):
        selected.append(i)
        for child in nodes[i].get('children', []):
            visit(child)

    visit(start)
    remap = {index: new for new, index in enumerate(selected)}
    doc['nodes'] = [nodes[i] for i in selected]
    for node in doc['nodes']:
        if 'children' in node:
            node['children'] = [remap[i] for i in node['children']]
    doc['scenes'], doc['scene'] = [{'nodes': [0]}], 0
    payload = json.dumps(doc, separators=(',', ':')).encode('utf-8')
    payload += b' ' * (-len(payload) % 4)
    # Release only the old terrace's mesh data. Material instances shared
    # with the registered library remain live.
    old_meshes = {obj.data for obj in old.children_recursive if obj.type == 'MESH'}
    for obj in [*old.children_recursive, old]:
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in old_meshes:
        if not mesh.users:
            bpy.data.meshes.remove(mesh)
    before = set(bpy.data.objects)
    with TemporaryDirectory(prefix='dmu-terrace-') as out:
        glb = Path(out) / 'terrace.glb'
        with glb.open('wb') as file:
            file.write(struct.pack('<4sIII4s', b'glTF', 2, 20 + len(payload) + len(binary), len(payload), b'JSON'))
            file.write(payload)
            file.write(binary)
        bpy.ops.import_scene.gltf(filepath=str(glb))
    imported = set(bpy.data.objects) - before
    replacement, = [obj for obj in imported if obj.name.startswith(label)]
    members = [replacement, *replacement.children_recursive]
    if set(members) != imported:
        raise ValueError('Unexpected objects in isolated D-Culture import')
    replacement.parent = floor
    replacement.matrix_basis = old_transform
    for obj in members:
        if target_collection not in obj.users_collection:
            target_collection.objects.link(obj)
        for collection in list(obj.users_collection):
            if collection != target_collection:
                collection.objects.unlink(obj)
        if obj.type == 'MESH':
            obj['campus_plan_floor'] = 'lib-1f'
            obj['component_role'] = 'drawing_floor_mesh'
    return sum(obj.type == 'MESH' for obj in members)


def finish_west_terrace_ground(roots):
    """Join the DEM paving and its cut face to the registered terrace's south edge."""
    from ground_finish import BASE_UV
    from survey_facade_doors import cut_prism

    # Three shared perimeter stations, measured on the registered paving mesh.
    # The cadastral cut crosses the terrace between SW and SE. Carry it to the
    # terrace footing at north -8.334 m. NW and SE remain fixed.
    sw = (3.5864, -4.2308)
    nw = (4.7961, 2.8462)
    se = (12.2661, -8.3340)
    def cross(a, b, x, y):
        return (b[0]-a[0])*(y-a[1]) - (b[1]-a[1])*(x-a[0])

    wedge = cross(nw, se, *sw)
    changed = {}
    land = roots['LAND']
    for obj in land.children_recursive:
        if obj.type != 'MESH' or obj.get('terrace_west_ground_join'):
            continue
        part = obj.get('부위')
        if part == '도서관 경인로 쪽 비탈 · 정사영상 지면':
            # The mapped paving already owns this strip. The old aerial image
            # crosses it on a diagonal and remains visibly above it near x=5.6.
            cut_prism(obj, Vector((0,0,0)), (Vector((1,0,0)),),
                      ((3.90, 7.34),), preserve_paving=False)
            changed[part] = 'clipped'
        elif part in ('지면 · 건물 사이 외부 마당과 보행 공간', '모형 절단면 · 본교 대지 경계'):
            world = obj.matrix_world
            inverse = world.inverted()
            moved = {}
            for vertex in obj.data.vertices:
                p = world @ vertex.co
                if not (sw[0]-.001 <= p.x <= se[0]+.001 and se[1]-.001 <= p.y <= nw[1]+.001):
                    continue
                if cross(sw, se, p.x, p.y) < -.002 or cross(nw, sw, p.x, p.y) < -.002:
                    continue
                weight = cross(nw, se, p.x, p.y)/wedge
                if weight <= 0:
                    continue
                # The cutaway and pavement have different subdivisions along
                # this boundary. Give their upper lips the same linear profile.
                if abs(cross(sw, se, p.x, p.y)) < .004 and p.z > -2:
                    t = max(0., min(1., (p.x-sw[0])/(7.33-sw[0])))
                    p.z = .7627 + (-.035-.7627)*t
                p.y += weight*(se[1]-sw[1])
                vertex.co = inverse @ p
                moved[vertex.index] = (p.x, p.y)
            if not moved:
                continue
            uv = obj.data.uv_layers.get(BASE_UV)
            if uv is not None and part.startswith('지면'):
                for loop in obj.data.loops:
                    if loop.vertex_index in moved:
                        x, y = moved[loop.vertex_index]
                        uv.data[loop.index].uv = (x/2.25, y/2.25)
            obj.data.update()
            changed[part] = len(moved)
        else:
            continue
        obj['terrace_west_ground_join'] = True
    return changed


def apply_terrace(roots, floors):
    land = roots['LAND']
    label = '도서관 D-Culture · 테라스 보행 기층'
    base = next((o for o in land.children_recursive if o.get('부위') == label), None)
    origin_x, origin_y, sill = floors['lib-1f']['origin']
    def register_finishes(footing):
        # These are the same surfaces used by the room navigator. The terrain
        # bearing stays below the grout; no second visible deck is needed.
        terrace = next((obj for obj in roots['LIB'].children_recursive
                        if obj.get('terrace_walk_surfaces')), None)
        if terrace is None:
            return
        if abs(floors['lib-1f']['angle']) > 1e-8:
            raise ValueError('D-Culture paving rectangles require the east/north registration')
        treads = json.loads(terrace['terrace_walk_surfaces'])
        footing['terrace_walk_surfaces'] = json.dumps([
            [origin_x+x0,origin_y+y0,origin_x+x1,origin_y+y1,sill+h]
            for x0,y0,x1,y1,h in treads], separators=(',', ':'))

    if base is not None:
        register_finishes(base)
    if base is not None and base.get('study_bar_grade'):
        return {'graded': [], 'footing': label, 'west_ground': finish_west_terrace_ground(roots)}
    x0, y0, x1, y1 = _PLAN_BOUNDS
    bounds = (origin_x + x0, origin_y + y0, origin_x + x1, origin_y + y1)
    # The former aerial slope stood up to 0.91m across the centre of the deck.
    # Reuse the same UV-preserving surface cuts as the adjacent doorway. The
    # transition stays on the road side of the filmed flat terrace.
    target = sill - .065
    graded = []
    for obj in list(land.children_recursive):
        part = obj.get('부위')
        if obj.type != 'MESH' or part not in _SURFACES:
            continue
        area = bounds
        if part == '도서관 경인로 쪽 비탈 · 정사영상 지면':
            # This old aerial patch extends past the glass to north +1.2m in
            # campus coordinates. At the filmed study bar it reached +0.91m,
            # covering the desk bases. Lower the entire intrusion, extending
            # the grade beyond the facade only for this superseded terrain.
            start = bounds[3] if base is not None else bounds[1]
            area = (bounds[0], start, bounds[2], max(bounds[3], 1.21))
        elif base is not None:
            continue
        _grade_low_paving(obj, [(*area, 2.0, target)])
        graded.append(part)

    # The detailed finished floor belongs to the drawing. The exterior walking
    # mesh ignores those indoor floor nodes, so share a thin structural base a
    # few millimetres below the finish for the outdoor crossing and its footing.
    if base is not None:
        base['study_bar_grade'] = True
        return {'graded': graded, 'footing': label, 'west_ground': finish_west_terrace_ground(roots)}
    x0, y0, x1, y1 = bounds
    top = sill - .009
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata([(x0,y0,top),(x1,y0,top),(x1,y1,top),(x0,y1,top)], [], [(0,1,2,3)])
    mesh.update()
    obj = bpy.data.objects.new(label, mesh)
    land.users_collection[0].objects.link(obj)
    obj.parent = land
    obj.matrix_parent_inverse = land.matrix_world.inverted()
    obj['부위'] = label
    obj['component_role'] = 'walk_surface'
    obj['study_bar_grade'] = True
    register_finishes(obj)
    return {'graded': graded, 'footing': label, 'west_ground': finish_west_terrace_ground(roots)}
