"""Tree root points in campus east/north/up metres, along Gyeongin-ro."""


def street_trees():
    """Yield the permanent registration number and its planting parameters.

    The main entrance film (00:02.50–00:06.13) separates a row of autumn
    deciduous trees from the lower clipped pines against the glass facade.
    Trunk spacing and height here are estimated from that film, the hedge
    and the street lamps. Roots sit on the planting triangles of the native
    model, alternating sides slightly as in the picture.
    """
    for index, (species, x, y, z, h, width, angle) in enumerate([
        ('autumn-maple', 44.50, -6.10, .883, 7.35, 5.10, 31),
        ('street-small-02', 48.80, -5.80, .925, 8.70, 5.80, 93),
        ('autumn-maple', 53.40, -4.40, 1.009, 7.10, 5.35, 204),
        ('street-small-02', 57.80, -1.00, 1.066, 8.65, 4.30, 156),
        ('oak-tree',     62.60,  1.00, 1.133, 8.30, 5.80, 281),
        ('street-small-02', 68.30,  3.00, 1.229, 7.65, 5.25, 7),
        ('birch-tree',   73.80,  4.30, 1.312, 7.60, 4.60, 101),
        ('oak-tree',     80.80,  5.50, 1.44, 8.35, 5.75, 238),
        ('autumn-maple', 86.10, 14.50, 2.78, 6.85, 5.00, 84),
    ], 1):
        yield index, ('hq-street', species, x, y, z, h, width, angle)
    # ID 10 was located directly underneath the tower awning. The entrance
    # film does not locate an individual stem here. Keep its ID reserved.

    # The four terrace trunks stand behind the seating in the narrow planted
    # strip seen at 00:09.125–00:14. The local root coordinates agree with the
    # raised bed built into the library terrace. Its top is +0.107 m above
    # campus datum (floor +0.03, planter 0.012 + 0.065).
    for index, (species, x, y, height, width, angle) in enumerate([
        ('autumn-maple',  7.760, -7.464, 5.75, 4.20, 166),
        ('street-small-02', 12.550, -7.494, 7.10, 5.05, 39),
        ('autumn-maple', 21.030, -7.484, 7.35, 5.25, 66),
        ('street-small-02', 28.430, -7.444, 6.45, 3.95, 223),
    ], 11):
        yield index, ('library-terrace', species, x, y, .107, height, width, angle)

    # At 7.750–9.125s there is a separate planting outside the terrace wall.
    # One bare broadleaf rises over the street-side edge of this planted verge.
    # At 8.8 s the outer tree has exposed twigs above the evergreen row.
    # The flared oak roots and broad green sprays do not match this silhouette.
    yield 15, ('library-verge', 'verge-winter-maple', 35.2, -15.5, .691, 7.85, 5.30, 126)


def refresh_street_trees(land, place):
    """Update changed street registrations on an already populated campus."""
    import bpy
    from math import degrees

    anchors = {ob.get('campus_tree_id'): ob for ob in land.children
               if ob.get('component_role') == 'tree_placement_anchor'}
    def retire(old):
        for part in list(old.children):
            mesh = part.data
            bpy.data.objects.remove(part, do_unlink=True)
            if mesh.users == 0:
                bpy.data.meshes.remove(mesh)
        bpy.data.objects.remove(old, do_unlink=True)

    changed = []
    if 'hq-street-10' in anchors:
        retire(anchors['hq-street-10'])
        changed.append('hq-street-10')
    for index, (zone, style, x, y, z, height, width, heading) in street_trees():
        key = f'{zone}-{index:02d}'
        old = anchors.get(key)
        if old is None:
            raise ValueError(f'Missing registered street tree: {key}')
        turn = (heading - degrees(old.matrix_basis.to_euler().z) + 180.) % 360. - 180.
        if old.get('tree_style') == style and abs(turn) < .001:
            continue
        # Keep canonical mesh names and the externally used campus_tree_id.
        # The master is saved only after all placement and export checks pass.
        collection = old.users_collection[0]
        retire(old)
        place(land, collection, zone, index, style, (x, y, z), height, width, heading)
        changed.append(key)
    return changed


def low_pines():
    """Two clipped pines against the HQ glass (east, north, base, height, width, yaw).

    Clip 02 at 00:02.50 and 00:03.875 shows layered, low branches in front
    of the taller autumn crowns. Their feet are on the existing planted bed.
    """
    return (
        (47.0, 2.0, .943, 1.80, 2.75, 38),
        (55.0, 3.4, 1.008, 2.05, 3.10, 191),
    )


def add_filmed_pines(land):
    """Place the short HQ pines and the tall, clear-stem pines behind the terrace."""
    from math import radians
    from random import Random

    import numpy as np
    from mathutils import Matrix, Vector
    from pine_pads import model
    from tree_detail import TreeMesh, material
    from trees_faculty import child

    existing = {obj.get('campus_pine_id') for obj in land.children}
    needles = material('수목 · 전정한 바늘잎', 'needle_spray.png', True)
    pads = material('수목 · 바늘잎 속의 촘촘한 잎송이', 'needle_pad.png', True)
    bark = material('수목 · 세로 결 껍질', 'bark.jpg')
    count = 0
    placements = [('hq-low', i, data) for i, data in enumerate(low_pines(), 1)]
    # Three independent stems and dark, sideways-spreading evergreen crowns are
    # visible behind the brick wall in film 02. Feet use the soil mesh beyond
    # the terrace, outside the shop, shelter seats and canopy.
    verge = ((19., -11., .692, 6.35, 4.65, 69),
             (26., -11., .788, 7.00, 5.50, 201),
             (31.4, -16.2, .676, 6.70, 5.10, 128))
    placements.extend(('library-verge', i, data) for i, data in enumerate(verge, 1))
    for zone, index, (x, y, z, height, width, angle) in placements:
        tall = zone == 'library-verge'
        pine_id = f'{zone}-pine-{index:02d}'
        if pine_id in existing:
            continue
        mesh = TreeMesh()
        clear = height * .44 if tall else 0.
        half_crown = (height-clear)/2
        model(mesh, Random((725 if tall else 281) + index),
              Vector((0, 0, clear + half_crown)), Vector((width / 2, width * .43, half_crown)),
              'evergreen' if tall else 'layered')
        # The source starts its bent trunk slightly above the planting bed.
        # Extend that exact basal ring down to the soil before fitting its size.
        ring = mesh.xyz[:7]
        center = sum(ring, Vector((0, 0, 0))) / len(ring)
        taper = 1.4 if tall else 1.
        first = mesh.add([Vector((center.x + (p.x-center.x)*taper,
                                  center.y + (p.y-center.y)*taper, 0.0)) for p in ring])
        for k in range(7):
            following = (k + 1) % 7
            mesh.face((first + k, first + following, following, k),
                      [(k/7, 0), ((k+1)/7, 0), ((k+1)/7, .28), (k/7, .28)],
                      0, True)
        rotation = Matrix.Rotation(radians(angle), 3, 'Z')
        offset = Vector((center.x, center.y, 0.0))
        points = np.array([rotation @ (p - offset) for p in mesh.xyz])
        span = np.ptp(points, axis=0)
        points[:, :2] *= width / max(span[0], span[1])
        points[:, 2] *= height / span[2]
        points += (x, y, z)
        mesh.xyz = [Vector(p) for p in points]
        label = '도서관 테라스 담 뒤 · 키 큰 소나무' if tall else '1호관 경인로 화단 · 낮은 전정송'
        obj = child(land, f'{label} {index}', Vector((x, y, z)))
        mesh.replace(obj, (bark, needles, needles, pads))
        obj['component_role'] = 'vegetation_detail'
        obj['campus_pine_id'] = pine_id
        obj['original_local_shape'] = ('정문 영상 7.750–9.125초 · pine_pads.evergreen' if tall
                                       else '1호관 사진 28 · pine_pads.layered')
        if tall:
            obj['campus_tree_zone'] = zone
            obj['tree_part'] = 'trunk'
        obj['tree_base_x'], obj['tree_base_y'], obj['tree_grade_m'] = x, y, z
        obj['tree_height_m'], obj['tree_crown_width_m'] = height, width
        count += 1
    return count
