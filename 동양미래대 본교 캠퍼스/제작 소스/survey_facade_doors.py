"""Cut photographed public doorways into the pre-existing exterior mesh.

Exterior glass, decals, backing and shell are often separate surfaces. Split only
the polygons inside the moving leaves' aperture, retaining UVs and surrounding
fixed lights, transoms, paving and fascia. Coordinates below use the viewer frame.
"""
from math import cos, pi, radians, sin

import bmesh
from mathutils import Vector


# x, foot height, z, outward yaw, leaf span, depth of backing, approach length.
# Glass coordinates are taken from the corresponding facade, rather than the
# nearest navigable point on the outdoor walk mesh (which can lie past a canopy).
DOORS = {
    # Two door banks and a fixed central pier, as built in patrol_h23.hall3.
    "h3-plaza-left": (7.81, 13.00, -67.78, pi, 1.82, .68, 4.50),
    "h3-plaza": (11.05, 13.00, -67.78, pi, 1.82, .68, 4.50),
    "h3-rear": (9.5, 12.64, -89.28, 0, 1.88, .70, 2.75),
    "h3-east": (62.58, 12.58, -78.10, pi/2, 1.88, 2.85, 2.85),
    "h3-west": (-41.60, 12.65, -81.80, -pi/2, 1.92, .90, 2.65),
    # Four glazed leaves beneath the piazza porch, split at its fixed mullion.
    "h4-plaza": (-46.30, 12.94, -51.77, pi/2, 1.58, .72, 4.60),
    "h4-plaza-east": (-46.30, 12.94, -53.56, pi/2, 1.80, .72, 4.60),
    "h4-field": (-66.52, 12.71, -51.10, -pi/2, 1.92, 1.20, 2.90),
    "h4-lift": (-54.90, 12.75, -89.31, 0, 1.84, 3.35, 2.55),
    # Photo 49: two moving panes at f=.325..847 in patrol_h6_field's third
    # field-facing bay; the photographed recess and its white rails face the turf.
    "h6-court": (-144.1474, 12.73, -112.6982, radians(-167.21347), 2.25, .95, 3.20),
    "h8-street": (-104.80, -.75, -39.70, radians(-167), 1.86, 4.55, 2.90),
}

EPSILON = .00012


def _separated(points, axes, spans):
    for axis, (lo, hi) in zip(axes, spans):
        values = [axis.dot(p) for p in points]
        if max(values) < lo + EPSILON or min(values) > hi - EPSILON:
            return True
    return False


def cut_prism(obj, base, axes, spans, *, preserve_paving=True):
    """Subtract one world-space rectangular opening from a mesh's visible faces.

    base and orthonormal axes are Blender world Vectors; spans are metre pairs
    along each axis relative to base. A door retains its floor by default.
    Stairwells can explicitly remove the paving covering the photographed flight.
    """
    world = obj.matrix_world
    corners = [world @ Vector(corner) - base for corner in obj.bound_box]
    if _separated(corners, axes, spans):
        return False
    bm = bmesh.new()
    try:
        bm.from_mesh(obj.data)
        inverse = world.inverted()
        # Transform planes once; scalar dot products below are in metres even
        # when the object's local matrix has rotation or a non-unit scale.
        offset = world.translation - base
        local_axes = [world.to_3x3().transposed() @ axis for axis in axes]
        local_spans = [(lo-offset.dot(axis),hi-offset.dot(axis))
                       for axis,(lo,hi) in zip(axes,spans)]

        def candidates():
            return [f for f in bm.faces if
                    not _separated([v.co for v in f.verts],local_axes,local_spans)]

        faces = candidates()
        if not faces:
            return False
        # Never introduce long seams outside the small box. After each plane
        # only those faces that could still intersect the aperture are split.
        for axis,(lo,hi),local_axis,bounds in zip(axes,spans,local_axes,local_spans):
            for position,local_position in zip((lo,hi),bounds):
                crossing = []
                for face in faces:
                    ds = [local_axis.dot(v.co)-local_position for v in face.verts]
                    if min(ds) < -EPSILON and max(ds) > EPSILON:
                        crossing.append(face)
                if crossing:
                    geom = set(crossing)
                    for face in crossing:
                        geom.update(face.edges)
                        geom.update(face.verts)
                    bmesh.ops.bisect_plane(
                        bm, geom=list(geom), dist=.000016,
                        plane_co=inverse @ (base+position*axis),
                        plane_no=local_axis.normalized())
                    faces = candidates()
        remove = []
        for face in faces:
            center = world @ face.calc_center_median()-base
            if all(lo+EPSILON < a.dot(center) < hi-EPSILON
                   for a,(lo,hi) in zip(axes,spans)):
                # Keep the threshold's usable top and paving under the door.
                normal = world.to_3x3().inverted().transposed() @ face.normal
                if preserve_paving and center.z < .16 and normal.normalized().z > .78:
                    continue
                remove.append(face)
        if not remove:
            return False
        bmesh.ops.delete(bm, geom=remove, context="FACES")
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        bm.to_mesh(obj.data)
        obj.data.update()
        return True
    finally:
        bm.free()


def _door_prism(key,height):
    x,foot,z,yaw,span,back,_ = DOORS[key]
    center = Vector((x,-z,foot))
    forward = Vector((sin(yaw),cos(yaw),0))
    across = Vector((forward.y,-forward.x,0))
    return (center,[across,forward,Vector((0,0,1))],
            [(-span/2-.017,span/2+.017),(-back,.47),(.001,height+.025)])


def cut_h3_west_bridge(roots,height=2.27):
    """Clear Hall 4's two overlapping bridge skins in Hall 3's west opening."""
    labels = {"연결통로 외장패널 줄눈 바탕","통로 옆 주황 외장판"}
    prism = _door_prism("h3-west",height)
    touched = []
    for obj in roots["H4"].children_recursive:
        label = str(obj.get("부위","")).rsplit(" · ",1)[-1]
        if obj.type=="MESH" and label in labels and cut_prism(obj,*prism):
            touched.append(obj.name)
    return touched


def prepare(roots, entries):
    """Set each side's calibrated pose and carve all existing facade layers."""
    import bpy
    bpy.context.view_layer.update()
    for space,spec in entries:
        row = DOORS.get(spec["key"])
        if row is None:
            continue
        x,foot,z,yaw,span,_,approach = row
        spec["outer"] = [x,foot,z,yaw]
        spec["outerWidth"] = span
        spec["outerApproach"] = approach
        prism = _door_prism(spec["key"],spec["height"])
        touched = []
        for obj in space.root.children_recursive:
            if obj.type!="MESH" or obj.get("survey_level") or obj.get("survey_door_key"):
                continue
            if cut_prism(obj,*prism):
                touched.append(obj.name)
        if spec["key"]=="h3-west":
            touched.extend(cut_h3_west_bridge(roots,spec["height"]))
        print("Exterior door aperture",spec["key"],len(touched),"facade layers",flush=True)
