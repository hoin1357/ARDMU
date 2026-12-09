"""Put separately hinged, closed leaves in the measured exterior apertures."""
import math

import bpy
from mathutils import Vector

from native_plan_apertures import drawn_facade_apertures
from survey_doors import frame
from survey_facade_doors import DOORS
from survey_geometry import Space


def _fix_h4_field_sidelight(roots):
    # The old survey put a handled door in the fixed bay next to both rear
    # entrances. Its original jambs still fit the opening in the facade.
    old = [obj for obj in roots["H4"].children_recursive
           if obj.get("survey_door_key") == "h4-field"
           and obj.get("survey_door_side") == "outer"]
    if not old:
        return
    x, foot, z, yaw, span, _, _ = DOORS["h4-field"]
    top = max((obj.matrix_world @ Vector(corner)).z
              for obj in old for corner in obj.bound_box) - foot
    space = Space(roots, "H4", "운동장 면", (x, -z, foot), math.degrees(-yaw))
    panel = "후문 옆 고정 유리"
    space.box(panel, 0, 0, .026, span, .020, top-.026, "glass")
    space.box(panel, 0, 0, 0, span, .072, .034, "metal")
    space.box(panel, 0, 0, .031, .042, .072, top-.031, "metal")
    space.finish()
    for obj in old:
        bpy.data.objects.remove(obj, do_unlink=True)


def glazed_bank_plane(root, center, outward, span):
    glass = next(obj for obj in root.children_recursive if obj.get('부위') == '6호관 아래 · 문짝 및 고정창')
    normal = Vector((*outward, 0))
    along = Vector((-normal.y, normal.x, 0))
    base = Vector(center)
    # The aperture cutter retains the actual vertices at both jambs. Use the
    # two cut edges even when the drawing and the photographed facade diverge.
    ends = []
    for sign in (-1, 1):
        edge = [glass.matrix_world @ v.co for v in glass.data.vertices
                if abs((glass.matrix_world @ v.co - base).dot(along) - sign*span/2) < .002]
        if not edge:
            raise ValueError('Missing fixed-glass jamb on the Hall 6 east entrance')
        depth = sum((p-base).dot(normal) for p in edge)/len(edge)
        ends.append(base + along*(sign*span/2) + normal*depth)
    direction = (ends[1]-ends[0]).normalized()
    return (ends[0]+ends[1])/2, (direction.y,-direction.x), (ends[1]-ends[0]).length


def apply_exterior_door_banks(roots, floors, only=None):
    if only is None:
        _fix_h4_field_sidelight(roots)
    banks = {}
    for key, owner, center, outward, span, _depth in drawn_facade_apertures(floors):
        if only is not None and key not in only:
            continue
        if key == 'h6-east':
            center, outward, span = glazed_bank_plane(roots[owner], center, outward, span)
        # These facade-relative parts may be regenerated on a revised campus.
        for obj in list(roots[owner].children_recursive):
            if obj.get("drawn_facade_bank") == key:
                bpy.data.objects.remove(obj, do_unlink=True)
        x, north, foot = center
        # The two Hall 4 outdoor landings are one threshold lower than the
        # registered interior floor. Carry the bottom rails down to its paving.
        if key.startswith("h4-field-"):
            foot = 12.71
        elif key == "h6-east":
            foot = 12.69
        height = center[2] + 2.23 - foot
        yaw = math.atan2(outward[0], outward[1])
        space = Space(roots, owner, "현관", (x, north, foot), math.degrees(-yaw))
        frame(space, 0, 0, (0, 1), span, height, key, "outer", "glass", True)
        for name, _, _ in space.parts:
            meta = space.part_properties.setdefault(name, {})
            meta["drawn_facade_bank"] = key
            if "survey_door_leaf" in meta:
                meta.update(component_role="articulated_facade_leaf",
                            survey_door_baked_open=False,
                            survey_facade_frame=[x, foot, -north, yaw, span, height])
        space.finish()
        banks[key] = 2
    return banks
