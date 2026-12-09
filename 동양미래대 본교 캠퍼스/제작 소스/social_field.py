"""The September 2024 event photos resolve a third lens on the southeast pitch light."""
from mathutils import Vector
import bpy

from ground_field import pitch_uv
from grounds import xy
from patrol_pitch_lights import HEIGHT

DAY = "https://www.dongyang.ac.kr/CrossEditor/binary/images/000034/KakaoTalk_Photo_2024-09-18-19-53-32_001.jpeg"
DUSK = "https://www.dongyang.ac.kr/CrossEditor/binary/images/000034/KakaoTalk_Photo_2024-09-18-19-53-35_019.jpeg"


def add_east_lens():
    pole = bpy.data.objects.get("운동장 남측 · 투광등 4")
    name = "운동장 남동쪽 투광등 · 가운데 등갓"
    if pole is None or bpy.data.objects.get(name):
        return 0
    along = (Vector(xy(*pitch_uv(100, 350))) - Vector(xy(*pitch_uv(0, 350)))).normalized().to_3d()
    inward = (Vector(xy(*pitch_uv(0, 300))) - Vector(xy(*pitch_uv(0, 350)))).normalized().to_3d()
    up = Vector((0, 0, 1))
    side_origin = up * (HEIGHT - .11) + .65 * along
    center = up * (HEIGHT - .11)
    source_direction = (inward - .38 * up + .16 * along).normalized()
    direction = (inward - .38 * up).normalized()
    rotation = source_direction.rotation_difference(direction)
    # Copy the same pole's visible lens and rim, preserving smoothing and scale.
    source_mesh = pole.data
    faces = [p for p in source_mesh.polygons
             if p.material_index in (1, 2) and p.center.dot(along) > 0]
    if not faces:
        raise ValueError("남측 투광등에서 재사용할 등갓을 찾을 수 없습니다.")
    indices = sorted({v for p in faces for v in p.vertices})
    remap = {old: new for new, old in enumerate(indices)}
    points = [center + rotation @ (source_mesh.vertices[i].co - side_origin) for i in indices]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], [tuple(remap[i] for i in p.vertices) for p in faces])
    for material in tuple(source_mesh.materials)[1:3]:
        mesh.materials.append(material)
    for face, src in zip(mesh.polygons, faces):
        face.material_index = src.material_index - 1
        face.use_smooth = src.use_smooth
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    pole.users_collection[0].objects.link(obj)
    obj.parent = pole
    obj['component_role'] = 'facade_detail'
    obj['campus_part'] = 'facade_detail'
    obj['부위'] = name
    obj['campus_field_deck'] = True
    obj['근거'] = DAY
    obj['비교 사진'] = DUSK
    obj['확인 범위'] = '동단 골대에 가까운 남측 기둥의 세 등갓. 사진 1 왼쪽과 야간 전경의 같은 기둥. 중심 각도와 외피 규격은 사진 비례.'
    return 1


def apply(roots):
    import social_h6
    import social_h7
    social_h6.apply(roots)
    social_h7.apply(roots)
    return add_east_lens()
