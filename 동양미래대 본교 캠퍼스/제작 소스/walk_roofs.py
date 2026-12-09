"""Walkable exterior roof faces from the rendered GLB, in Three.js metres."""

import numpy as np


def _roof_side_walls(tris, normals, solid):
    """Block the rendered fascia under raised roof sheets, including along slopes."""
    for face in tris[np.abs(normals[:, 1]) < .0002]:
        low, a, b = face[np.argsort(face[:, 1])]
        if a[1] - low[1] < .04:
            continue
        edge = b[[0, 2]] - a[[0, 2]]
        length = np.linalg.norm(edge)
        if length < .04:
            continue
        side = np.array([-edge[1], edge[0]]) * (.005 / length)
        # Keep the wall just below the local roof, even on a sloping edge.
        # The top triangles themselves provide the precise landing height.
        parts = max(1, int(np.ceil((b[1] - a[1]) / .08)))
        for i in range(parts):
            start = a[[0, 2]] + edge * (i / parts)
            end = a[[0, 2]] + edge * ((i + 1) / parts)
            top = a[1] + (b[1] - a[1]) * (i / parts)
            solid([start-side, end-side, end+side, start+side], low[1], top-.01, stepped=True)


def add_roof_surfaces(group, name, meta, tris, add_floor, solid):
    role = meta.get('component_role', '')
    shelter = ((group == 'site' and name.startswith('한볕뜰 · 얇은 차양과 가로보')) or
               (group == 'land' and name.startswith('농구장 서쪽 차양') and
                ('항공사진 지붕' in name or '회색 처마' in name)))
    if not shelter and group not in ('hq', 'lib', 'link', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8'):
        return
    # Blender truncates object names. For the numbered halls the part label
    # retains the complete source name; HQ and library labels name whole wings.
    label = name + ' ' + meta.get('부위', '')
    shell = role in ('shell_proxy', 'footprint_shell')
    roof = role == 'roof_outline' or any(word in label for word in ('지붕', '옥상', '옥탑', '파라펫'))
    entrance_cover = any(word in label for word in (
        '현관 차양', '차양 유리', '차양 반투명 유리판', '캐노피 유리판',
        '곡면 분할 유리', '중앙 현관 납작한 차양', '안뜰 출입구의 흰 차양',
        '금속 차양', '아래층 돌출 차양', '현관 청회색 차양',
    ))
    if not (roof or entrance_cover or shell or shelter) or role == 'roof_section':
        return
    # In particular, do not turn glazing, window fittings or the thin
    # vertical seam meshes repeated over facades into floors.
    normals = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])
    if any(wall in label for wall in ('흰 지붕 · 옆면', '금속 지붕 접힌 테두리', '서울시 자료의 광장 쪽 돌출부')):
        _roof_side_walls(tris, normals, solid)
    top = tris[(normals[:, 1] > .0002) & (normals[:, 1] > .50 * np.linalg.norm(normals, axis=1))]
    if not len(top):
        return
    # A named collection of screws or trim can have many small horizontal
    # faces but no surface on which even one foot would fit.
    spread = top.max(axis=(0, 1)) - top.min(axis=(0, 1))
    if min(spread[0], spread[2]) < .25:
        return
    projected = np.cross(top[:, 1] - top[:, 0], top[:, 2] - top[:, 0])[:, 1]
    if projected.max() < .18:
        return
    add_floor(top, group, 'roof', upper_only=True)
    if shell:
        return  # Already exported as a closed, composite footprint.

    # Flat caps of penthouses, raised wings and entrance awnings need solid
    # sides and an underside too. Use the top triangles' footprints (a hull
    # across a recessed roof would incorrectly close courtyards). For a
    # sloped roof the triangles above remain the exact landing surface.
    # Only extrude when the object has a base and a single flat top height.
    top_y = top[:, :, 1]
    bottom = tris[:, :, 1].min()
    ceiling = top_y.max()
    if ceiling - bottom < .035 or np.ptp(top_y) > .025:
        return
    for face in top:
        solid(face[:, [0, 2]], bottom, float(face[:, 1].mean()), stepped=ceiling-bottom <= .4)
