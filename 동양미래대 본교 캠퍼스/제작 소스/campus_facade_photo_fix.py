"""Use the two different blue finishes visible on the exterior bulletin boards in photo 05."""
import bpy

BOARD = "3·4호관 사이 연결교와 게시판 · "
PARTS = ("파란 게시판 기둥", "게시판 파란 받침", "게시판 테두리")
PAINT = "연결통로 게시판 · 05번 사진의 밝은 파란 도장"


def _linear(channel):
    value = channel / 255.0
    return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4


def apply_existing(scene):
    """Split the combined per-part meshes into material slots; geometry is unchanged."""
    labels = {BOARD + name for name in PARTS}
    objects = [obj for obj in scene.objects if obj.type == "MESH" and obj.get("부위") in labels]
    if len(objects) != len(PARTS):
        raise ValueError("Could not identify both joined exterior bulletin boards.")
    paint = bpy.data.materials.get(PAINT)
    if paint is None:
        paint = objects[0].data.materials[0].copy()
        paint.name = PAINT
    # Near board face from the original photo: approx (38,132,227); compensate for diffuse shading.
    rgba = tuple(_linear(c) for c in (51, 140, 233)) + (1.0,)
    paint.diffuse_color = rgba
    paint.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = rgba
    for obj in objects:
        mesh = obj.data
        ys = [(obj.matrix_world @ poly.center).y for poly in mesh.polygons]
        split = (min(ys) + max(ys)) / 2
        # Photo 05 looks towards decreasing Y. Its far board keeps the original navy finish.
        if mesh.materials.find(paint.name) < 0:
            mesh.materials.append(paint)
        slot = mesh.materials.find(paint.name)
        for poly, y in zip(mesh.polygons, ys):
            if y > split:
                poly.material_index = slot
        mesh.update()
    return len(objects)
