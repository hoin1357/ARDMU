"""Add the surfaces resolved in the two full-resolution October garden photos."""
from pathlib import Path

import bpy
from mathutils import Vector
from patrol_hqlib import GRADE, PREFIX, Piece, surface

SOURCE = 'https://m.blog.naver.com/money1950/224062473501'
MARK = '도서관 화단 · 2025 원본 사진 보완'


def plaque(site, original):
    # Existing face corners run west-east on the high edge, then east-west on
    # the low edge. Screen left is east in the actual oblique photograph.
    printed = surface('화단 표찰 실제 촬영면', (48, 49, 55), .52, .12)
    node = printed.node_tree.nodes.get('표찰 촬영면')
    if not node:
        node = printed.node_tree.nodes.new('ShaderNodeTexImage')
        node.name = '표찰 촬영면'
        node.image = bpy.data.images.load(
            str(Path(__file__).with_name('social_garden_assets') / 'garden-plaque.png'),
            check_existing=True)
        if not node.image.packed_file:
            node.image.pack()
        node.extension = 'EXTEND'
        shader = printed.node_tree.nodes.get('Principled BSDF')
        printed.node_tree.links.new(node.outputs['Color'], shader.inputs['Base Color'])

    original.data.materials[0] = printed
    original.data.uv_layers.active.data.foreach_set('uv', [1, 1, 0, 1, 0, 0, 1, 0])
    # The shared pink planter coping tops out at +.27. The photographed
    # plate sits on a separate block and dark lip above that coping.
    lift = original.matrix_world.inverted_safe().to_3x3() @ Vector((0, 0, .06))
    for vertex in original.data.vertices:
        vertex.co += lift
    original.data.update()
    original['확인 범위'] = '같은 날 두 사진에서 밝은 세 줄이 보인다. 글자는 판독하지 않고 실제 촬영된 표면을 담았다.'
    original['사진 근거'] = SOURCE + ' · 20251031_144809.jpg, 20251031_144823.jpg'

    dark = surface('표찰 검은 몸체', (45, 45, 50), .58, .12)
    foot = surface('표찰 아래의 옅은 회색 받침', (128, 124, 122), .81, .02)
    p = Piece(site, '작은 표찰의 쐐기 몸체와 별도 받침')
    # The photographed plate already supplies the tilted top.
    x0, x1, y0, y1 = 43.24, 43.74, 33.30, 33.44
    z0, zh, zl = GRADE + .309, GRADE + .52, GRADE + .35
    p.face([(x1, y1, z0), (x0, y1, z0), (x0, y1, zl), (x1, y1, zl)], dark)
    p.face([(x0, y1, z0), (x0, y0, z0), (x0, y0, zh), (x0, y1, zl)], dark)
    p.face([(x1, y0, z0), (x1, y1, z0), (x1, y1, zl), (x1, y0, zh)], dark)
    p.prism(x0-.025, x1+.025, y0-.012, y1+.026, GRADE+.258, z0, foot)
    p.finish('동쪽 화단 작은 검은 판과 그 아래 밝은 받침. 보이는 윤곽에서 비례를 맞춤.')['사진 근거'] = SOURCE


def coping(site):
    # The narrow cap wraps down the plaza face, where it used to be one
    # flat top polygon. Existing guard, curb, path and grade are unchanged.
    cap = surface('경계석 윗돌', (164, 137, 125), .72, .03)
    p = Piece(site, '난간 경계석의 붉은 윗돌 노출면')
    x0, x1, y0, y1 = 35.44, 39.71, 33.42, 33.63
    lo, hi = GRADE + .179, GRADE + .24
    p.face([(x1,y1+.001,lo), (x0,y1+.001,lo),
            (x0,y1+.001,hi), (x1,y1+.001,hi)], cap)
    p.face([(x1+.001,y0,lo), (x1+.001,y1,lo),
            (x1+.001,y1,hi), (x1+.001,y0,hi)], cap)
    p.finish('복도 쪽 사진 두 장과 반대쪽 사진 한 장에서 확인한 분홍빛 덮개 아래 띠. 안쪽 깊이와 계단은 미확인.')['사진 근거'] = SOURCE


def apply(roots):
    site = roots['SITE']
    if site.get(MARK):
        return
    # Blender shortens object names by UTF-8 byte count.
    original = next(obj for obj in site.children
                    if obj.name.startswith(PREFIX+'생울타리 앞 경사') and len(obj.data.vertices) == 4)
    plaque(site, original)
    coping(site)
    site[MARK] = True
