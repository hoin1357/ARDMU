"""Bind the ten original plaza door meshes to their public walk-through portals."""
from math import atan2

from mathutils import Matrix, Vector


# Outdoor frames are the same metre coordinates used by plan_routes.js. The
# original doors are individual meshes with their pulls and glazing intact.
_BANKS = {
    '본부 광장문': ('hq4', (52.174, 55.842, 59.954), 13.5151, -27.24, 2.2),
    '도서관 광장문': ('lib4', (16.624, 19.573), 13.03754, -27.955, 2.4),
}


def _edges(obj, headquarters):
    vertices = obj.data.vertices
    if headquarters:
        # rear.py places the first face from the hinge to the latch. Its
        # middle leaf is partially open in the original photograph and mesh.
        return vertices[0].co, vertices[1].co
    # interior_ready.py preserved eight vertices of glass and eight of pull.
    # Hinge at the edge opposite the pull, midway through the glass thickness.
    glass = [v.co for v in vertices[:8]]
    lo, hi = min(p.x for p in glass), max(p.x for p in glass)
    if sum(v.co.x for v in vertices[8:16]) / 8 < (lo + hi) / 2:
        lo, hi = hi, lo
    center = sum(glass, Vector((0, 0, 0))) / len(glass)
    return Vector((lo, center.y, center.z)), Vector((hi, center.y, center.z))


def _angle(edge, direction):
    return atan2(edge.x * direction.y - edge.y * direction.x,
                 edge.x * direction.x + edge.y * direction.y)


def prepare_plaza_leaf(obj):
    if obj.get('component_role') != 'door_leaf':
        return False
    bank = next((record for prefix, record in _BANKS.items() if obj.name.startswith(prefix)), None)
    if bank is None:
        return False
    label, xs, height, z, width = bank
    world = obj.matrix_world.copy()
    hinge, latch = _edges(obj, label == 'hq4')
    hinge, latch = world @ hinge, world @ latch
    index = min(range(len(xs)), key=lambda i: abs(hinge.x - xs[i]))
    center = xs[index]
    leaf = -1 if hinge.x < center else 1
    # Use the facade's local axes: the survey transform includes a small
    # rotation. Closed leaves point inward, and opened leaves toward the plaza.
    axes = obj.parent.matrix_world.to_3x3()
    tangent = axes @ Vector((1, 0, 0))
    if tangent.x * (center - hinge.x) < 0:
        tangent.negate()
    outward = axes @ Vector((0, 1, 0))
    close_angle = _angle(latch - hinge, tangent)
    if abs(close_angle) > 1.e-6:
        swing = Matrix.Translation(hinge) @ Matrix.Rotation(close_angle, 4, 'Z') @ Matrix.Translation(-hinge)
        obj.matrix_world = swing @ world
    obj['survey_door_key'] = f'{label}-plaza-{index + 1}'
    obj['survey_door_side'] = 'outer'
    obj['survey_door_leaf'] = leaf
    obj['survey_door_pivot'] = [hinge.x, hinge.z, -hinge.y]
    obj['survey_door_angle'] = _angle(tangent, outward)
    obj['survey_facade_frame'] = [center, height, z, 0.0, width, 2.23]
    obj['survey_door_baked_open'] = False
    obj['plaza_door_baked_open'] = False
    return True
