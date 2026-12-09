"""Add video-based public interior studies to the existing Blender campus."""
import bpy
from mathutils import Matrix

# Visual floor registrations within the exterior volumes. Heights are approximate.
FLOORS = (
    ("1h-1f", "HQ", 0, "1호관 1층"),
    ("1h-4f", "HQ", 12.9, "1호관 4층"),
    ("lib-1f", "LIB", 0, "도서관 1층"),
    ("lib-4f", "LIB", 12.9, "도서관 4층"),
    ("3h-1f", "H3", 0, "3호관 1층"),
    ("4h-1f", "H4", 0, "4호관 1층"),
    ("4h-6f", "H4", 18.5, "4호관 6층"),
    ("6h-1f", "H6", 0, "6호관 1층"),
)


def apply(scene, roots):
    from indoor_library import build_floor as build_library
    from indoor_commons import build_floor as build_commons
    from campus_room_finishes import apply as finish_surfaces

    collection = bpy.data.collections.new("영상으로 재구성한 실내")
    scene.collection.children.link(collection)
    for key, building, height, label in FLOORS:
        before = set(bpy.data.objects)
        previous_collections = set(bpy.data.collections)
        builder = build_library if building == "LIB" else build_commons
        builder(key)
        objects = set(bpy.data.objects) - before
        if not any(obj.type == "MESH" for obj in objects):
            raise ValueError(f"{key} has no floor geometry")
        finish_surfaces([obj for obj in objects if obj.type == "MESH"])
        floor_collection = bpy.data.collections.new(label + " · 실내")
        collection.children.link(floor_collection)
        root = bpy.data.objects.new(label + " · 영상 실내", None)
        floor_collection.objects.link(root)
        root["campus_room"] = key
        root["floor_study"] = "영상 기준 대표 공간, 실측 전"
        root["building"] = building
        for obj in objects:
            for existing in list(obj.users_collection):
                existing.objects.unlink(obj)
            floor_collection.objects.link(obj)
            if obj.parent not in objects:
                obj.parent = root
        for empty in set(bpy.data.collections) - previous_collections - {floor_collection}:
            if not empty.objects and not empty.children:
                bpy.data.collections.remove(empty)
        parent = roots[building]
        root.parent = parent
        # Align the scene in world axes, independently of the building root's rotation.
        center = parent.matrix_world.translation.copy()
        center.z += height
        root.matrix_world = Matrix.Translation(center)
        root.empty_display_size = 0.25
        scene.view_layers[0].update()
