"""Upper windows visible in the December 2024 campus field video."""

from pathlib import Path

import bpy

from patrol_h6_field import A, ALONG, BAY
from shot_entrances import FaceParts, finish


VIDEO = 'https://www.youtube.com/watch?v=oDcNDpNsaAM&t=40s'
SOURCE_KEY = '운동장면 서쪽 6~8번째 칸 고창 영상'
SIGN = Path(__file__).parent / 'h6' / 'assets' / 'field-sign-detail.jpg'


def apply_sign():
    material = bpy.data.materials['관람석 실사진 · 안내판 앞면']
    if material.get('근접 사진 대조'):
        return
    texture = next(node for node in material.node_tree.nodes if node.type == 'TEX_IMAGE')
    photo = bpy.data.images.load(str(SIGN), check_existing=True)
    photo.pack()
    photo.filepath = '//h6/assets/' + SIGN.name
    texture.image = photo
    material['근접 사진 대조'] = 'https://m.blog.naver.com/money1950/224062473501'
    material['범위'] = '사진 20 왼쪽 1)~4)와 문구 일부. 오른쪽은 22번 사진 그대로, 작은 글과 뒷면 미확인.'


def apply(roots):
    apply_sign()
    root = roots['H6']
    if root.get(SOURCE_KEY):
        return
    base = float(root['base_z'])
    floor = (float(root['eave_z']) - base) * .96 / 5
    parts = FaceParts(root, A.xy, ALONG.xy)
    glass = finish('운동장 고창 · 어두운 개폐 유리', '#50504c', .43, .14)
    frame = finish('운동장 고창 · 흑색 금속틀', '#3c403d', .4, .34)
    # Align the visible dark rail with the same window assembly
    # already measured in the previous five bays on this elevation.
    for bay_index in (5, 6, 7):
        left = BAY * (bay_index + .13)
        pane_width = BAY * .75 / 4
        for storey in range(1, 5):
            sill = base + floor * (storey + .06)
            low = sill + floor * .87 * .34
            high = sill + floor * .87 * .49
            for pane in range(4):
                x0 = left + pane_width * pane + .054
                x1 = left + pane_width * (pane + 1) - .054
                parts.front('6~8번째 칸 · 짙은 가로창', glass, x0, x1, .091, low, high)
                for z in (low, high):
                    parts.block('6~8번째 칸 · 가로 창틀', frame, x0, x1, .092, .117, z - .019, z + .019)
    parts.save()
    root[SOURCE_KEY] = VIDEO
    root['운동장 창 근거 시각'] = '00:40, 00:44, 00:48. 사진 비례. 동쪽 끝 두 칸의 지상층은 미확인.'
