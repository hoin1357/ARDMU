"""Replace the bare-earth cut between the field and Hall 4 with the upper walk."""
from math import hypot

import bmesh
import bpy
from mathutils import Vector

from ground_finish import material, mapping
from grounds import xy
from shot_envelopes import create_obj
from shot_pavilion import Entry


LEVEL = 12.37  # Adjacent field deck in the registered model, not a spot survey.
EAST = -66.235  # Hall 4 west footprint.
SOUTH, NORTH = 25.72, 86.41
TITLE = '8호관 엘리베이터와 운동장 사이 · 평평한 보도블록길'
NOTE = '사용자 현장 확인 · 운동장층 엘리베이터 옆길은 연속된 평평한 보도블록길. 블록의 색·배열·개별 치수, 경계와 하부 구조의 정확한 형상은 미확인.'


def west_stations():
    # Follow the existing H8 entrance apron, then the registered east field
    # rim (same orthophoto pixels as shot_envelopes.DECK). The last station
    # stops at Hall 4's corner where the existing upper yard resumes.
    mid, high = xy(52, 57), xy(65, 14)
    t = (NORTH - mid[1]) / (high[1] - mid[1])
    return [(-83.86, SOUTH), xy(18, 237), xy(22, 193), mid,
            (mid[0] + t * (high[0] - mid[0]), NORTH)]


def west_x(y, stations):
    for (x0, y0), (x1, y1) in zip(stations, stations[1:]):
        if y <= y1 + .0001:
            return x0 + (x1 - x0) * (y - y0) / (y1 - y0)
    return stations[-1][0]


def remove_cut(obj, stations):
    """Clip the former valley out, preserving nearby terrain and its UVs."""
    # Clip the few terrain owners only. This includes split copies of the
    # same survey under the rooftop court, but excludes its paving and trees.
    matrix = obj.matrix_world.copy()
    bounds = [matrix @ Vector(p) for p in obj.bound_box]
    if (min(p.x for p in bounds) > EAST + .01 or max(p.x for p in bounds) < -84
            or min(p.y for p in bounds) > NORTH + .01 or max(p.y for p in bounds) < SOUTH - .01):
        return
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    outline = stations + [(EAST, NORTH), (EAST, SOUTH)]
    inv = matrix.inverted_safe()
    for a, b in zip(outline, outline[1:] + outline[:1]):
        dx, dy = b[0] - a[0], b[1] - a[1]
        distance = hypot(dx, dy)
        normal = Vector((-dy / distance, dx / distance, 0))
        origin = Vector((*a, 0))
        lo_x, hi_x = sorted((a[0], b[0]))
        lo_y, hi_y = sorted((a[1], b[1]))
        candidates = []
        for face in bm.faces:
            points = [matrix @ v.co for v in face.verts]
            if (max(p.x for p in points) < lo_x - .001 or min(p.x for p in points) > hi_x + .001
                    or max(p.y for p in points) < lo_y - .001 or min(p.y for p in points) > hi_y + .001):
                continue
            d = [(p - origin).dot(normal) for p in points]
            if min(d) < -.00002 and max(d) > .00002:
                candidates.append(face)
        if candidates:
            edges = {e for f in candidates for e in f.edges}
            verts = {v for e in edges for v in e.verts}
            bmesh.ops.bisect_plane(bm, geom=[*verts, *edges, *candidates], dist=.00001,
                                   plane_co=inv @ origin,
                                   plane_no=matrix.to_3x3().transposed() @ normal)
    deleted = []
    for face in bm.faces:
        p = matrix @ face.calc_center_median()
        if SOUTH - .0001 <= p.y <= NORTH + .0001 and west_x(p.y, stations) - .0001 <= p.x <= EAST + .0001:
            deleted.append(face)
    if deleted:
        bmesh.ops.delete(bm, geom=deleted, context='FACES')
        bm.normal_update()
        bm.to_mesh(obj.data)
        obj.data.update()
    bm.free()


def apply(roots):
    root = roots['H8']
    if root.get('운동장층 평지 보도'):
        return
    entry = Entry(root)
    land = roots['LAND']
    stations = west_stations()
    owners = ('지면 · 4호관 서측 · 수림 경사', '지면 · 4호관 서쪽 운동장 사이 포장 통로',
              '지면 · 건물 사이 외부 마당과 보행 공간', '운동장 상부 데크 · 경사면 접합 측면',
              '운동장 데크 · 북동 포장 접합면')
    for obj in list(land.children_recursive) + list(root.children_recursive):
        if obj.type == 'MESH' and str(obj.get('부위', '')).startswith(owners):
            remove_cut(obj, stations)

    # The photographed entrance treads and rails stand on a short existing
    # apron. Meet its toe along its real outer edge without burying any tread.
    # Beyond this edge the entire walking width shares one field datum.
    vertices, faces = [], []
    rows = sorted({y for _, y in stations} | {26.08, 28., 31., 34., 37., 38., 39., 40.})
    for y in rows:
        left = west_x(y, stations)
        apron_end = entry.a.x + (2.55 - (y - entry.a.y) * entry.n.y) / entry.n.x
        toe = min(EAST - .04, max(left + .02, apron_end))
        inner = min(EAST - .02, toe + 1.55)
        blend = max(0., min(1., (y - 37.8) / 2.2))
        low = entry.grade + .006  # Keep the photographed apron face visible at the overlap.
        low += blend * (LEVEL - low)
        vertices.extend([(left, y, low), (toe, y, low), (inner, y, LEVEL), (EAST, y, LEVEL)])
    count = len(vertices)
    vertices.extend([(x, y, -2.) for x, y, _ in vertices[:count]])
    for i in range(len(rows) - 1):
        for j in range(3):
            k = 4 * i + j
            faces.append((k, k + 1, k + 5, k + 4))
    ntop = len(faces)
    faces.extend(tuple(i + count for i in reversed(face)) for face in faces[:ntop])
    rim = list(range(4)) + list(range(7, count, 4)) + list(range(count - 2, count - 5, -1)) + list(range(count - 8, 0, -4))
    for a, b in zip(rim, rim[1:] + rim[:1]):
        faces.append((a, a + count, b + count, b))
    collection = next(o for o in root.children_recursive if o.get('부위') == '정면 돌계단').users_collection[0]
    paving = create_obj(root, collection, TITLE, vertices, faces, material('pavers'), 'walk_surface')
    basement = bpy.data.materials.get('8호관과 4호관 사이 · 하부 단면 미확인')
    if basement is None:
        from campus_mesh import rgb_material
        basement = rgb_material('#A3A39A').copy()
        basement.name = '8호관과 4호관 사이 · 하부 단면 미확인'
    paving.data.materials.append(basement)
    for p in paving.data.polygons:
        p.material_index = int(p.index >= ntop)
    bpy.context.view_layer.update()
    mapping(paving, {0: ('pavers', 1.60, 0.)})
    paving['terrain_fill_ceiling'] = round(entry.grade - .12, 3)
    paving['근거'] = NOTE
    paving['보행면 자료판'] = 3
    root['운동장층 평지 보도'] = NOTE
    remaining = '난간 전체 길이, 포장 치수·색·줄눈 위치, 배수 구배와 하부 구조는 미확인.'
    root['상부 현관 옆 미확인'] = remaining
    for ob in root.children_recursive:
        label = ob.get('부위', '')
        if label.startswith(('상부 출입구 우측', '우측 보도', '정면 계단과 우측 보도 앞')):
            ob['미확인'] = remaining
        if label == '상부 출입구 우측 · 두 난간 사이 포장':
            ob['경계'] = '사진에서 확인되는 짧은 현관 옆 보도. 바깥쪽 운동장 보도블록길은 사용자 현장 확인.'
    for key in ('운동장 동쪽 급사면 마감 미확인 표시', '급사면 중립 표시 면 수'):
        if key in root:
            del root[key]
    bpy.context.view_layer.update()
