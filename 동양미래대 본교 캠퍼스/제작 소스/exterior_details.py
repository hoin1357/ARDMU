"""Photo-registered additions to the native HQ and library exteriors."""

import bpy
from mathutils import Vector

GURO_PHOTOS = 'https://www.guro.go.kr/www/selectBbsNttView.do?bbsNo=1141&key=4115&nttNo=196375'
SEOUL_FACES = 'https://smap2.eseoul.go.kr:5432/tile.sqlite/building_2025/10/544/477.jpg'


def hq_east_lights(root):
    """The top light and rail are visible on the nine aligned glazed openings."""
    name = '동측 단창 · 상단 고정창과 가로틀'
    if bpy.data.objects.get(name):
        return
    # Use only the outward face of each existing upper pane. The frame stays
    # aligned even if the whole HQ root has moved or the window span is edited.
    source_names = ('동측 단창 · 유리', '하부 어두운 개구부 · 유리')
    sources = [o for o in root.children_recursive if o.name in source_names]
    world_to_root = root.matrix_world.inverted_safe()
    vertices, faces, slots = [], [], []

    def face(world, slot):
        start = len(vertices)
        vertices.extend(tuple(world_to_root @ Vector(p)) for p in world)
        faces.append(tuple(range(start, start + len(world))))
        slots.append(slot)

    for obj in sources:
        coords = [obj.matrix_world @ v.co for v in obj.data.vertices]
        east = max(p.x for p in coords)
        for poly in obj.data.polygons:
            p = [coords[i] for i in poly.vertices]
            if any(abs(v.x - east) > .001 for v in p):
                continue
            bottom, top = min(v.z for v in p), max(v.z for v in p)
            if top - bottom < 1:
                continue
            left, right = min(v.y for v in p), max(v.y for v in p)
            # On Guro photograph 4 the top sash occupies approximately a
            # quarter of the complete opening. The original lower sash stays.
            rail = bottom + .65 * (top - bottom)
            face([(east+.008,left,rail),(east+.008,right,rail),
                  (east+.008,right,top),(east+.008,left,top)], 0)
            for x in (east+.011,east+.036):
                face([(x,left,rail-.019),(x,right,rail-.019),
                      (x,right,rail+.019),(x,left,rail+.019)], 1)
            face([(east+.011,left,rail+.019),(east+.036,left,rail+.019),
                  (east+.036,right,rail+.019),(east+.011,right,rail+.019)],1)
    if not faces:
        return
    mat = bpy.data.materials.new('1호관 동쪽 창 · 청회색 상단 고정창')
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    mat.diffuse_color = (.117,.158,.164,1)
    shader.inputs['Base Color'].default_value = mat.diffuse_color
    shader.inputs['Metallic'].default_value = .24
    shader.inputs['Roughness'].default_value = .31
    frame = bpy.data.materials.get('진회색 창틀')
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    mesh.materials.append(frame or mat)
    mesh.polygons.foreach_set('material_index', slots)
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    root.users_collection[0].objects.link(obj)
    obj.parent = root
    obj['component_role'] = 'exterior_detail'
    obj['사진 근거'] = GURO_PHOTOS+' (사진 4) · '+SEOUL_FACES
    obj['근거와 범위'] = '동쪽 끝벽의 기존 개구부 상단에 보이는 회청색 면과 가로틀. 사진 비례로 분할했고 유리의 제품과 창 뒤는 미확인.'


def apply(scene, roots):
    from exterior_library_measured import apply as apply_library

    apply_library(scene, roots)
    hq_east_lights(roots['HQ'])
    from exterior_library_photo_geometry import align_link_glazing
    align_link_glazing(roots['LINK'])
