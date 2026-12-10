"""Fit the filmed ground-floor lift pocket and the field-level landing of Hall 8.

The lower hall uses 8호관1층엘레베이터 00:00–00:10.25 and photos 77, 79 and 81.
Each landing has a registered car on the axis of its surveyed entrance.
"""
import json
import math

import bpy
from mathutils import Vector

from survey_facade_doors import cut_prism
from survey_geometry import Space, _materials
from survey_interiors import horizontal_bar, recessed_light
from photo_h8_entrance_soffit import apply_entrance_soffit
from native_h8_car import add_ground_car
from native_h8_field import apply_field_lobby
from native_h8_registration import fit_ground_lobby, register_ground


def floor_face(s, name, x0, y0, x1, y1, z, material, ceiling=False):
    corners=[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)]
    s.face(name,corners[::-1] if ceiling else corners,material)


def join_old_wall(s, objects):
    # One short extension of the same walkable lobby joins the strip alongside
    # the first stair flight. Keep the original UV/AO on the other walls.
    base=Vector(s.world(0,0,0))
    axes=[Vector((s.cs,s.sn,0)),Vector((-s.sn,s.cs,0)),Vector((0,0,1))]
    spans=[((-1.00,.38),(-5.20,-4.98),(-.03,2.75)),
           ((.205,.408),(-8.29,-5.02),(-.03,2.75))]
    for obj in objects:
        if obj.type!='MESH' or obj.get('부위','').split(' · ')[-1] not in ('벽체','걸레받이'):
            continue
        for box in spans:
            cut_prism(obj,base,axes,box,preserve_paving=False)


def align_lobby_pier(s, objects, plan):
    # Photos 69 and 80 show a full-height concrete pier bearing the evacuation
    # map. Photos 79 and 81 look across the old second, unsigned placement
    # toward the lockers and stairs. Use the existing signed return's footprint.
    # The inferred position and upper dimensions are not surveyed measurements.
    columns = next(obj for obj in objects if obj.get('부위','').endswith(' · 로비 광장 기둥'))
    axes = [Vector((s.cs,s.sn,0)),Vector((-s.sn,s.cs,0)),Vector((0,0,1))]
    cut_prism(columns,Vector(s.world(0,0,0)),axes,
              [(2.96,3.60),(-1.46,-.82),(-.05,5.92)],preserve_paving=False)
    duplicate = next(block for block in plan['blocks']
                     if abs(block[0]-2.98)<.01 and abs(block[1]+1.44)<.01)
    plan['blocks'].remove(duplicate)
    signed = next(block for block in plan['blocks']
                  if abs(block[0]-5.43)<.01 and abs(block[1]-2.58)<.01)
    signed[5] = 5.87
    horizontal_bar(s,'피난안내도 기둥 상부',(5.47,3.07),(6.55,2.779),
                   3.162,.44,5.87-3.162,'concrete')


def lift_pocket(s):
    # The narrow new strip completes the already modeled space beside the
    # stair. Add floor below that strip only to avoid coplanar stone.
    floor_face(s,'승강기 앞 이어지는 석재 바닥',-.98,-8.30,.31,-5.10,0,'atrium_floor')
    floor_face(s,'승강기 전실 흰 천장',-.98,-8.30,1.66,-5.10,2.74,'white',True)
    s.wall('승강기 전실 돌림벽',(-1.,-8.32),(-1.,-5.10),0,2.76,'white')
    s.box('승강기 전실 측벽',1.67,-7.22,0,.115,2.27,2.75,'white',block=True)
    for x,y,w,d in [(-.922,-6.71,.034,3.17),(1.60,-7.20,.026,2.22)]:
        s.box('회색 전실 걸레받이',x,y,0,w,d,.095,'base')
    # The return wall, fire cabinet, yellow warning tiles and low outlet were
    # recorded in a single continuous turn from 3.25 to 8.25 seconds.
    s.box('전실 소화전 반매입함',1.60,-6.88,.31,.08,.59,1.00,'metal')
    s.rod('전실 소화전 적색등',(1.55,-7.04,1.22),(1.51,-7.04,1.22),.052,'red')
    s.box('전실 대피 안내도',1.60,-6.88,1.38,.018,.52,.34,'sign_white')
    s.box('전실 대피 안내도 상단',1.586,-6.88,1.66,.014,.48,.042,'red')
    s.box('승강기 맞은편 낮은 콘센트',-.926,-7.65,.28,.012,.20,.094,'steel')
    for cy in (-6.30,-7.65):
        s.box('전실 점형 블록',.22,cy,.004,.59,.285,.014,'yellow')
        for i in range(10):
            for j in range(5):
                x=-.04+.058*i; y=cy-.115+.057*j
                s.rod('점자블록 돌기',(x,y,.019),(x,y,.025),.011,'yellow',sides=6)
    for y in (-5.65,-7.31):
        recessed_light(s,.27,y,2.735)


def stair_soffit(s):
    # The long diagonal highlights in photo 81 cross the walls too: lens flare
    # from these five round fixtures, not a pattern of physical ceiling strips.
    s.box('계단 현관 낮은 천장 앞턱',3.36,-4.43,3.075,7.26,1.32,.142,'white')
    for u in (.27,1.76,3.29,4.84,6.38):
        recessed_light(s,u,-4.94,3.073)
    for u in (1.03,3.96,5.84):
        s.rod('천장 원형 스피커',(u,-4.25,3.068),(u,-4.25,3.077),.067,'base',sides=18)
    s.box('천장 비상구 표시',2.82,-4.78,2.92,.042,.23,.151,'green')
    for u in (2.10,4.74):
        s.rod('계단 손스침 목재 덧댐',(u,-5.13,.852),(u,-8.73,2.77),.033,'wood')
    # Cast-concrete tie holes in both sidewalls are most distinct either side
    # of the red boards, and repeat at the same course as the opening head.
    for wall,delta in ((.39,.003),(6.39,-.003)):
        for v in (-5.55,-6.43,-7.31,-8.19):
            if wall<1 and v< -5.8:continue  # the lift alcove takes this bay
            for z in (.63,1.45,2.27,3.09):
                s.rod('계단 콘크리트 폼타이',(wall,v,z),(wall+delta,v,z),.016,'base',sides=8)


def apply_h8_film(roots):
    owner=roots['H8']
    if owner.get('h8_film_lobby'):
        fit_ground_lobby(roots)
        return apply_entrance_soffit(roots)
    objects=[obj for obj in owner.children_recursive if obj.get('survey_level')=='inside8f1']
    anchor=next(obj for obj in objects if obj.get('survey_plan'))
    plan=json.loads(anchor['survey_plan'])
    # The existing material datablocks include the photographed texture maps
    # and contact shading. Keep them when using Space on a reopened master.
    for mat in bpy.data.materials:
        if mat.name.startswith('현장사진 · '):
            _materials.setdefault(mat.name.removeprefix('현장사진 · '),mat)
    s=Space(roots,'H8','8호관 영상 · 1층 승강기 전실',plan['origin'],
            math.degrees(plan['angle']),'inside8f1')
    join_old_wall(s,objects)
    align_lobby_pier(s,objects,plan)
    lift_pocket(s)
    add_ground_car(s,plan)
    stair_soffit(s)
    s.finish()
    plan['rects'].append([-.98,-8.30,.32,-5.09])
    plan['ceilings'][:0]=[[-.98,-8.30,1.66,-5.10,2.74],[-.27,-5.09,6.99,-3.77,3.075]]
    plan['blocks'].extend(s.blocks)
    # Registered against the photographed LED support and shop-door jambs
    # at the walk avatar's eye height. Both stations clear the entrance leaves.
    plan['views'].update({'69':[-.32,2.32,-35.62,8.85],
                          '77':[17.9,-3.29,97.26,-2.42],
                          '79':[6.66,1.82,-145.57,.44],
                          '80':[4.48,-1.38,97.83,4.27],
                          '81':[4.14,2.36,-89.26,1.97]})
    anchor['survey_plan']=json.dumps(plan,ensure_ascii=False,separators=(',',':'))
    apply_field_lobby(roots)
    register_ground(roots)
    fit_ground_lobby(roots)
    apply_entrance_soffit(roots)
    owner['h8_film_lobby']=True
    return len(s.parts)
