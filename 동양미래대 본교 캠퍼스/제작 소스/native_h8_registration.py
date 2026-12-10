"""Register both ends of the recorded Hall 8 ground floor to the campus mesh."""
import json
import math

import bpy
from mathutils import Matrix, Vector

from native_h8_slice import shift_rear_mesh
from survey_geometry import Space, _materials
from survey_interiors import flight, recessed_light
from survey_facade_doors import cut_prism


# At this cross-section the film shows the open tiled approach to the stairs.
# The lockers, Subway, LED, map-bearing pier, and the two external doors stay
# with the street. The stair flight, its five downlights and the lift pocket
# stay together. Neither documented group is stretched or mirrored.
SPLIT = -4.45
CAP = 8.70
LEFT, RIGHT = -1.0, 8.4


def floor_xy(plan, x, y):
    cs, sn = math.cos(plan['angle']), math.sin(plan['angle'])
    return Vector((plan['origin'][0]+cs*x-sn*y, plan['origin'][1]+sn*x+cs*y))


def car_center(plan):
    car = plan['lifts'][0]
    return floor_xy(plan, car['x']+car['w']/2, car['y']+car['h']/2)


def mark_auditorium_foyer_doors(plan):
    # The camera passes the pair below the LED board at 104–106 s of
    # 8호관엘베입구와계단. Both banks open onto the same photographed foyer.
    labels = {'h8-lobby-a':'8호관 강당홀 유리문 · 계단 쪽',
              'h8-lobby-b':'8호관 강당홀 유리문 · CU 쪽'}
    for door in plan['interiorDoors']:
        if door['key'] in labels:
            door.update(category='auditorium-foyer',label=labels[door['key']])


def shifted(row, du, dv):
    x0,y0,x1,y1,*tail = row
    return [x0+du,y0+dv,x1+du,y1+dv,*tail]


def divided(row, du, dv):
    x0,y0,x1,y1,*tail = row
    if y0 >= SPLIT or x0 >= CAP:
        return [row]
    xcut, ycut = min(CAP,x1), min(SPLIT,y1)
    result = [shifted([x0,y0,xcut,ycut,*tail],du,dv)]
    if y1 > ycut:
        result.append([x0,ycut,x1,y1,*tail])
    if x1 > xcut:
        result.append([xcut,y0,x1,ycut,*tail])
    return result


def move_object(obj, delta):
    matrix = obj.matrix_world.copy()
    matrix.translation += delta
    obj.matrix_world = matrix


def align_stair_side_doors(s, du, dv):
    # The sill and concrete nose in photo 81 put these closed leaves at the
    # front of the side bay. Keep their photographed rails, pulls and finish.
    near, far, line = 4.79,6.24,-6.31
    before = Vector(s.world(6.38+du,-5.06+dv,.055))
    after = Vector(s.world(near,line,.055))
    rot = Matrix.Rotation(s.angle,4,'Z')
    scale = Matrix.Diagonal(Vector(((far-near)/1.94,1.,(2.25-.055)/(2.58-.055),1.)))
    transform = Matrix.Translation(after) @ rot @ scale @ rot.inverted() @ Matrix.Translation(-before)
    labels = {'계단 왼쪽 실버 유리문','계단 유리문 가운뎃틀','유리문 긴 손잡이'}
    for obj in s.root.children:
        if obj.type!='MESH' or obj.get('survey_level')!='inside8f1':
            continue
        if obj.get('부위','').split(' · ')[-1] not in labels:
            continue
        if obj.data.users>1:
            obj.data=obj.data.copy()
        world=obj.matrix_world
        obj.data.transform(world.inverted() @ transform @ world,shape_keys=True)
        obj.data.update()
    # Give the tinted pane a solid back so the public side is opaque from
    # oblique angles. The adjoining volume is visible only from the lobby.
    mid=(near+far)/2
    s.box('계단 측실 닫힌 유리 뒷판',mid,line-.028,.085,far-near-.04,.035,2.14,'tint')
    s.box('계단 측실 유리문 윗가로틀',mid,line+.008,1.86,far-near,.075,.048,'metal')
    s.box('계단 측실 낮은 상인방',(4.15+6.64)/2,line-.08,2.25,2.49,.19,.98,'concrete')
    for x0,x1 in ((4.15,near),(far,6.64)):
        s.box('계단 측실 콘크리트 앞기둥',(x0+x1)/2,line-.08,0,x1-x0,.19,2.25,'concrete')
    end=-5.06+dv
    s.wall('계단 측실 콘크리트 돌림벽',(4.15,end),(4.15,line-.14),0,3.23,'concrete')
    s.blocks.append([4.09,end,6.70,line+.04,0,3.23])


def complete_paving(s, du, dv):
    end, mid = SPLIT+dv, SPLIT+dv/2
    sections = [[LEFT,mid,RIGHT,SPLIT],[LEFT+du,end,RIGHT+du,mid]]
    def side_wall(a, b):
        s.wall('로비 콘크리트 옆벽',a,b,0,3.23,'concrete')
        s.wall('로비 걸레받이',a,b,.01,.11,'base',thickness=.16)
        s.blocks.append([min(a[0],b[0])-.06,min(a[1],b[1])-.06,
                         max(a[0],b[0])+.06,max(a[1],b[1])+.06,0,3.23])
    for x0,y0,x1,y1 in sections:
        s.face('바닥',[(x0,y0,0),(x1,y0,0),(x1,y1,0),(x0,y1,0)],'atrium_floor')
        s.face('천장',[(x0,y1,3.23),(x1,y1,3.23),(x1,y0,3.23),(x0,y0,3.23)],'chalk')
        for x in (x0,x1):
            # Photo 2837: this single frontage carries the open passage beside the ATM.
            if abs(x-RIGHT)<.00001 and abs(y1-SPLIT)<.00001:continue
            side_wall((x,y0),(x,y1))
    for x0 in (LEFT,RIGHT):
        side_wall((x0,mid),(x0+du,mid))
    for u in (1.44,4.45,6.61):
        recessed_light(s,u+du*.5,mid,3.22)
    align_stair_side_doors(s,du,dv)
    from photo_h8_atm_mouth import add_mouth
    add_mouth(s,sections)
    s.finish()
    return sections


def align_bin_wall(stairs, objects, plan, du, dv):
    # Photo 81: the clear strip from the outside stair stringer to the
    # first bin is about half the central flight width. 79 shows the
    # lift approach behind the short return. Keep the left pier fixed.
    offset, depth = -.78, .96
    axis=Vector((stairs.cs,stairs.sn,0))
    along=Vector((-stairs.sn,stairs.cs,0))
    origin=Vector(stairs.origin)
    fixtures={'계단 옆 분리수거함','분리수거함 검은 윗면','분리수거함 투입구','분리수거함 다리',
              '계단 옆 벽 점검함','점검함 적색 램프'}
    for obj in objects:
        name=obj.get('부위','').split(' · ')[-1]
        if name in fixtures:
            move_object(obj,axis*offset)
        elif name=='계단 로비 모서리 기둥':
            world=obj.matrix_world.copy()
            inverse=world.inverted()
            for vert in obj.data.vertices:
                point=world @ vert.co
                local=point-origin
                if local.dot(axis)<1.5:
                    shift=axis*offset
                    if local.dot(along)<-5.03:
                        shift-=along*depth
                    vert.co=inverse @ (point+shift)
            obj.data.update()
    for block in plan['blocks']:
        x,y=block[0]-du,block[1]-dv
        pier=abs(x-.15)<.002 and abs(y+5.28)<.002
        bin_body=abs(y+5.0575)<.003 and abs(block[2]-block[0]-.307)<.003
        if pier or bin_body:
            block[0]+=offset
            block[2]+=offset
            if pier:
                block[1]-=depth


def fit_ground_lobby(roots):
    hall=roots['H8']
    previous=hall.get('registered_foyer_finish',0)
    if previous >= 2:
        return
    objects=[o for o in hall.children if o.get('survey_level')=='inside8f1' and o.type=='MESH']
    anchor=next(o for o in objects if o.get('survey_plan'))
    plan=json.loads(anchor['survey_plan'])
    for mat in bpy.data.materials:
        if mat.name.startswith('현장사진 · '):
            _materials.setdefault(mat.name.removeprefix('현장사진 · '),mat)
    angle=math.degrees(plan['angle'])
    lobby=Space(roots,'H8','8호관 1층 열린 계단 로비',plan['origin'],angle,'inside8f1')
    du,dv=plan['stairShift']
    stairs=Space(roots,'H8','8호관 1층 로비 반전 계단',lobby.world(du,dv,0),angle,'inside8f1')
    align_bin_wall(stairs,objects,plan,du,dv)
    if previous==1:
        # Existing registered floors retain their measured objects and nav.
        for obj in objects:
            part=obj.get('부위','').split(' · ')[-1]
            if part in {'반전 계단 콘크리트 측면','반전 계단 콘크리트 밑면'}:
                obj.data.polygons[0].flip()
                obj.data.update()
        anchor['survey_plan']=json.dumps(plan,ensure_ascii=False,separators=(',',':'))
        hall['registered_foyer_finish']=2
        return
    def part(o):
        return o.get('부위','').split(' · ')[-1]
    def shift(o,u,v):
        move_object(o,Vector(lobby.world(u,v,0))-Vector(lobby.origin))
    signed={'피난안내도 기둥 상부','로비 안내도 콘크리트 돌출벽','피난안내도 게시대','로비 피난안내도','안내도 고정핀'}
    for obj in objects:
        name=part(obj)
        # Photo 80 puts the projecting CU logo between the green fascia and
        # the signed pier. Move the map, brackets and collider with the pier.
        if name in signed:
            shift(obj,.49,0)
        elif name in {'서브웨이 창 안쪽 간판','서브웨이 표지'}:
            # Place the lettering on the public face of the opaque top light.
            shift(obj,0,-.115)
        elif name in {'CU 돌출 로고 몸체','CU 돌출 로고 앞면'}:
            shift(obj,-.11,-.04)
    block=next(b for b in plan['blocks'] if abs(b[0]-5.43)<.002 and abs(b[1]-2.58)<.002)
    block[0]+=.49
    block[2]+=.49
    # Photo 81 and 1F film at 2 s show a central stone flight and a return
    # structure beside it. The official stair symbol supplies the turn. The
    # pocket beside the lift remains open. Only the opposite side is traced.
    original={'계단 디딤판','미끄럼 방지 띠','계단 손잡이','계단 난간','사진에 보이는 계단참'}
    for obj in objects:
        name=part(obj)
        if ((obj.get('부위','').startswith('8호관 1층 강당 홀과 로비 · ') and name in original)
                or name=='계단 손스침 목재 덧댐'):
            bpy.data.objects.remove(obj,do_unlink=True)
            continue
        if name in {'천장','천장 단차','계단 현관 낮은 천장 앞턱'}:
            axes=[Vector((stairs.cs,stairs.sn,0)),Vector((-stairs.sn,stairs.cs,0)),Vector((0,0,1))]
            cut_prism(obj,Vector(stairs.origin),axes,[(4.736,6.125),(-9.47,-4.155),(2.89,5.98)],preserve_paving=False)
    low, high=2.105,4.735
    outer=6.125
    toe,back=-4.80,-9.47
    count,going,rise=13,.28,.153
    turn=toe-count*going
    mid=count*rise
    upper=4.14
    flight(stairs,(low+high)/2,toe,count,high-low,along='-v',rise=rise,run=going,finish='stone')
    for x in (low+.05,high-.05):
        stairs.rod('계단 손스침 목재 덧댐',(x,toe,.888),(x,turn,mid+.888),.029,'wood')
    def landing(label,left,right,near,far,z):
        stairs.box(label,(left+right)/2,(near+far)/2,z-.15,right-left,far-near,.15,'stone')
        stairs.treads.append([left,near,right,far,z])
    landing('두 계단 사이 반전참',low,outer,back,turn,mid)
    for i in range(count):
        v0=turn+i*going
        y=mid+(upper-mid)*(i+1)/count
        stairs.box('돌아 오르는 계단 디딤판',(high+outer)/2,v0+going/2,y-.185,
                   outer-high,going,.185,'stone')
        stairs.treads.append([high,v0,outer,v0+going,y])
    # A continuous underside and side faces stop the daylight visible between
    # the treads at oblique angles, while the ground lobby stays open below.
    for x in (high,outer):
        cheek=[(x,turn,mid-.20),(x,toe,upper-.20),(x,toe,upper),(x,turn,mid)]
        stairs.face('반전 계단 콘크리트 측면',cheek[::-1] if x==high else cheek,'concrete')
        stairs.rod('반전 계단 손스침',(x,turn,mid+.88),(x,toe,upper+.88),.035,'metal')
        for i in range(0,count+1,3):
            v=turn+i*going
            z=mid+(upper-mid)*i/count
            stairs.rod('반전 계단 난간 기둥',(x,v,z),(x,v,z+.88),.022,'steel')
    stairs.face('반전 계단 콘크리트 밑면',[(high,turn,mid-.20),(high,toe,upper-.20),
              (outer,toe,upper-.20),(outer,turn,mid-.20)],'concrete')
    landing('상부 수평참',high,outer,toe,-4.155,upper)
    top=6.24
    stairs.box('상부참 닫힌 마감벽',(high+outer)/2,-4.13,upper,outer-high,.05,top-upper,'concrete')
    stairs.blocks.append([high,-4.17,outer,-4.10,upper,top])
    for x in (high,outer):
        stairs.box('계단실 천장 단차',x,(back-4.155)/2,4.36,.035,-4.155-back,top-4.36,'concrete')
    for y in (back,-4.155):
        stairs.box('계단실 상부 끝벽',(high+outer)/2,y,4.36,outer-high,.035,top-4.36,'concrete')
    stairs.box('반전 계단 위 천장',(high+outer)/2,(back-4.155)/2,top,
               outer-high,-4.155-back,.10,'chalk')
    stairs.finish()
    plan['treads']=[r for r in plan['treads'] if not
        (abs(r[0]-(low+du))<.002 and abs(r[2]-(high+du))<.002 and r[1]<toe+dv)]
    plan['treads'].extend(shifted(r,du,dv) for r in stairs.treads)
    plan['blocks'].extend(shifted(r,du,dv) for r in stairs.blocks)
    plan['ceilings'].insert(0,shifted([high,back,outer,-4.155,top],du,dv))
    anchor['survey_plan']=json.dumps(plan,ensure_ascii=False,separators=(',',':'))
    hall['registered_foyer_finish']=2


def register_ground(roots):
    owner = roots['H8']
    anchors = {o.get('survey_level'):o for o in owner.children if o.get('survey_plan')}
    lower_anchor = anchors['inside8f1']
    lower = json.loads(lower_anchor['survey_plan'])
    mark_auditorium_foyer_doors(lower)
    upper = json.loads(anchors['inside8f4']['survey_plan'])
    street = next(d for d in lower['doors'] if d.get('key')=='h8-street')
    street_center = floor_xy(lower,*street['inner'][:2])
    outer = street['outer']
    entry_delta = Vector((outer[0]-street_center.x, -outer[2]-street_center.y,
                          outer[1]-lower['origin'][2]))
    shaft_delta = car_center(upper)-car_center(lower)-entry_delta.to_2d()
    cs,sn = math.cos(lower['angle']),math.sin(lower['angle'])
    du,dv = cs*shaft_delta.x+sn*shaft_delta.y, -sn*shaft_delta.x+cs*shaft_delta.y
    if not (-3.<du<0 and -5.<dv<-1.):
        raise ValueError(f"Unexpected Hall 8 ground control points: {du=}, {dv=}")
    space = Space(roots,'H8','8호관 1층 열린 계단 로비',lower['origin'],
                  math.degrees(lower['angle']),'inside8f1')
    for obj in list(owner.children):
        if obj.type=='LIGHT' and obj.get('survey_fixture_light') and '8호관 1층' in obj.name:
            pos = obj.matrix_world.translation
            x,y = pos.x-space.origin[0],pos.y-space.origin[1]
            at_rear = cs*x+sn*y<CAP and -sn*x+cs*y<SPLIT
            move_object(obj,entry_delta+Vector((shaft_delta.x,shaft_delta.y,0)) if at_rear else entry_delta)
            continue
        if obj.get('survey_level')!='inside8f1':
            continue
        if obj.get('부위','').endswith(' · 계단 현관 낮은 천장 앞턱'):
            move_object(obj,Vector((shaft_delta.x,shaft_delta.y,0)))
        else:
            shift_rear_mesh(obj,space,du,dv,split=SPLIT,cap=CAP)
        move_object(obj,entry_delta)
        if 'survey_door_pivot' in obj:
            x,y,z = obj['survey_door_pivot']
            obj['survey_door_pivot'] = [x+entry_delta.x,y+entry_delta.z,z-entry_delta.y]
    lower['origin'] = list(Vector(lower['origin'])+entry_delta)
    space.origin = lower['origin']
    area = complete_paving(space,du,dv)
    for key in ('rects','blocks','floorLevels','treads','ceilings'):
        result = []
        for row in lower.get(key,[]):
            if key=='ceilings' and abs(row[4]-3.075)<.001:
                result.append(shifted(row,du,dv))
            else:
                result.extend(divided(row,du,dv))
        lower[key] = result
    lower['rects'].extend(area)
    lower['blocks'].extend(space.blocks)
    lower['ceilings'][:0] = [[*r,3.23] for r in area]
    lower['lifts'][0]['x'] += du
    lower['lifts'][0]['y'] += dv
    view = lower['views'].get('81')
    if view:
        view[0] += du
        view[1] += dv
    lower['stairShift'] = [du,dv]
    if (car_center(upper)-car_center(lower)).length > .001:
        raise ValueError("Hall 8 lift cars are not vertically registered")
    lower_anchor['survey_plan'] = json.dumps(lower,ensure_ascii=False,separators=(',',':'))
