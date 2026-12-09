"""Hall 8 lift car, from 8호관엘베내부 (0.75–14.875 s).

The clear door fits the existing photographed landing frame. Inside dimensions
are estimates from the door, mirror and corner proportions, not a shaft survey.
"""
import bpy
import numpy as np
from mathutils import Vector

from survey_facade_doors import cut_prism
from survey_geometry import _materials, material


WIDTH, DEPTH, HEIGHT, OPENING = 1.80, 1.65, 2.30, .98
GROUND_FRAME = 1.23
FACING = {'N': (0, 1), 'E': (1, 0), 'S': (0, -1), 'W': (-1, 0)}


def etched_panel_material():
    """Repeat the recorded steel motif in a single image on the wall sheets."""
    key = 'h8_lift_etched'
    if key in _materials:
        return key
    mat = material('metal').copy()
    mat.name = '현장사진 · ' + key
    shader = mat.node_tree.nodes.get('Principled BSDF')
    width, height = 128, 512
    y, x = np.mgrid[:height, :width]
    # One texture repeat spans 0.24 m. Alternating rows are half a cell apart.
    row = y / height * 36
    u = ((x / width * 4 + (row.astype(int) % 2) / 2) % 1) - .5
    v = row % 1 - .5
    angle = np.arctan2(v, u)
    radius = np.hypot(u, v)
    flower = .195 + .073 * np.cos(5 * angle)
    z = y / height
    strength = .23 + .77 * np.exp(-((z - .53) / .30) ** 2)
    tint = .72 - .44 * strength * np.clip((flower - radius) * 23, 0, 1)
    rgba = np.ones((height, width, 4), dtype=np.float32)
    rgba[:, :, :3] = tint[:, :, None] * [.98, .985, 1.]
    image = bpy.data.images.new('8호관 승강실 · 음각 스테인리스', width, height, alpha=False)
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    node = mat.node_tree.nodes.new('ShaderNodeTexImage')
    node.image = image
    mat.node_tree.links.new(node.outputs['Color'], shader.inputs['Base Color'])
    shader.inputs['Metallic'].default_value = .53
    shader.inputs['Roughness'].default_value = .34
    _materials[key] = mat
    return key


def add_car(s, plan, cx, cy, facing='N', *, opening=OPENING, head=2.15):
    """Fit a car behind the clear landing opening. Facing points into the hall."""
    nx, ny = FACING[facing]
    def xy(side, depth):
        return cx + ny * side - nx * depth, cy - nx * side - ny * depth

    def box(label, side, depth, z, w, d, h, mat, *, block=False):
        s.box(label, *xy(side, depth), z, w if ny else d, d if ny else w, h, mat, block=block)

    def bounds(side0, depth0, side1, depth1):
        a, b = xy(side0, depth0), xy(side1, depth1)
        return [min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])]

    def panel(label, a, b, z, top, mat):
        u0, v0 = xy(*a)
        u1, v1 = xy(*b)
        repeat = (abs(u1-u0) + abs(v1-v0)) / .24
        s.face(label, [(u0,v0,z),(u1,v1,z),(u1,v1,top),(u0,v0,top)], mat,
               uv=[(0,0),(repeat,0),(repeat,1),(0,1)])

    half, door_half = WIDTH / 2, opening / 2
    plan['rects'].append(bounds(-half, -.012, half, DEPTH))
    plan.setdefault('ceilings', []).insert(0, [*bounds(-half, 0, half, DEPTH), HEIGHT])
    x, y, x1, y1 = bounds(-half, 0, half, DEPTH)
    plan['lifts'] = [dict(x=x,y=y,w=x1-x,h=y1-y,face=facing,opening=opening)]
    s.aperture(cx, cy, (nx,ny), opening, 0, head)

    box('승강실 석재 바닥',0,DEPTH/2,-.062,WIDTH,DEPTH,.073,'darkstone')
    box('승강실 문턱',0,.025,.005,opening,.178,.016,'metal')
    for depth in (-.027,.006,.039,.072):
        box('승강실 문턱 레일 홈',0,depth,.021,opening,.006,.002,'steel')
    box('승강실 후면',0,DEPTH+.024,0,WIDTH+.09,.048,HEIGHT,'metal',block=True)
    box('승강실 천장틀',0,DEPTH/2,HEIGHT,WIDTH+.075,DEPTH+.055,.058,'steel')
    for side in (-1,1):
        box('승강실 측면',side*(half+.022),DEPTH/2,0,.044,DEPTH+.048,HEIGHT,'metal',block=True)
        box('승강실 출입구 옆 내벽',side*(half+door_half)/2,.023,0,
            half-door_half,.052,head+.01,'metal',block=True)
        box('승강실 문선',side*(door_half+.024),-.026,0,.048,.155,head+.01,'metal')
        box('승강실 천장 확산판',side*WIDTH*.237,DEPTH/2,HEIGHT-.009,
            WIDTH*.455,DEPTH-.154,.008,'light')
    box('승강실 문틀 상부',0,-.005,head,WIDTH,.16,HEIGHT-head,'metal')
    pattern = etched_panel_material()
    panel('승강실 안쪽 패턴판',(half,DEPTH-.003),(-half,DEPTH-.003),.18,HEIGHT-.08,pattern)
    for side in (-1,1):
        # Each interior-facing panel winds toward the middle of the cabin.
        x = side * (half-.003)
        a, b = ((x,DEPTH),(x,0)) if side<0 else ((x,0),(x,DEPTH))
        panel('승강실 측면 패턴판',a,b,.18,HEIGHT-.08,pattern)
        box('승강실 벽 하단 띠',side*(half-.009),DEPTH/2,.018,.016,DEPTH,.146,'steel')
    # A long rectangular mirror in the side wall is visible during the turn
    # at 02.875s. The physical surface stays opaque with low roughness.
    mirror = 'h8_lift_mirror'
    if mirror not in _materials:
        mat = material('metal').copy()
        mat.name = '현장사진 · ' + mirror
        shader = mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = .12
        shader.inputs['Metallic'].default_value = .9
        _materials[mirror] = mat
    box('승강실 거울 테두리',half-.012,DEPTH*.55,.98,.018,DEPTH*.74,.92,'steel')
    box('승강실 거울',half-.026,DEPTH*.55,1.,.012,DEPTH*.74-.035,.88,mirror)
    for side in (-1,1):
        a, b = xy(side*(half-.08),.24), xy(side*(half-.08),DEPTH-.21)
        s.rod('승강실 수평 손잡이',(*a,.90),(*b,.90),.022,'metal',sides=12)
        for depth in (.29,DEPTH-.26):
            a, b = xy(side*(half-.082),depth), xy(side*(half-.008),depth)
            s.rod('승강실 손잡이 받침',(*a,.90),(*b,.90),.020,'steel')
    return plan['lifts'][0]


def add_ground_car(s, plan):
    """Open the survey shell beside the first stair, retaining its stair width."""
    cx, cy = .20, -8.205
    axes = [Vector((s.cs,s.sn,0)),Vector((-s.sn,s.cs,0)),Vector((0,0,1))]
    base = Vector(s.world(cx,cy,0))
    # Earlier lobby geometry ends inside the new car. Remove just the wall
    # and skirting in the car pocket, retaining both sides of the staircase.
    for obj in s.root.children_recursive:
        label = obj.get('부위','').split(' · ')[-1]
        if obj.get('survey_level') == 'inside8f1' and label in ('벽체','걸레받이'):
            cut_prism(obj,base,axes,[(-WIDTH/2-.05,WIDTH/2+.05),(-DEPTH-.05,.10),(-.035,HEIGHT+.09)],
                      preserve_paving=False)
    # The 1F close view (09.50 s) separates the two silver returns from the
    # mobile leaves. The existing 1.23 m surround encloses the same car opening
    # as the field floor.
    left, right = cx-GROUND_FRAME/2, cx+GROUND_FRAME/2
    for a,b in [(-1.,left),(right,1.67)]:
        s.box('승강기 전실 문옆벽',(a+b)/2,-8.32,0,b-a,.115,2.76,'white')
        s.box('회색 전실 걸레받이',(a+b)/2,-8.244,.0,b-a,.039,.095,'base')
    s.box('승강기 전실 문 위 벽',cx,-8.32,2.15,GROUND_FRAME,.115,.61,'white')
    for side in (-1,1):
        s.box('전실 깊은 스테인리스 문선',cx+side*(GROUND_FRAME+OPENING)/4,-8.25,
              .01,(GROUND_FRAME-OPENING)/2,.14,2.14,'metal')
    s.box('승강기 호출판',left-.19,-8.228,1.02,.14,.074,.285,'steel')
    for z in (1.11,1.20):
        s.rod('승강기 호출 버튼',(left-.19,-8.188,z),(left-.19,-8.175,z),
              .025,'metal',sides=12)
    s.box('승강기 위치 표시창',cx,-8.24,2.27,.30,.049,.095,'black')
    return add_car(s,plan,cx,cy,'N')
