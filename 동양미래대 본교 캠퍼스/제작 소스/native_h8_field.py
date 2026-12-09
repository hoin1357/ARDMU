"""The glass wind lobby and lift opposite the sports field on Hall 8's fourth floor."""
import json
import math

import bpy
from mathutils import Vector

from native_h8_car import add_car
from shot_pavilion import Entry
from survey_doors import frame
from survey_facade_doors import cut_prism
from survey_geometry import Space
from survey_interiors import recessed_light
from native_h8_field_porch import apply_field_porch


FIELD_ENTRY = "h8-field-entrance"
VESTIBULE = "h8-field-vestibule"
LEVEL = "inside8f4"
OUTER_WIDTH, INNER_WIDTH = 1.66, 1.58
# Floor-plane projection of the four 30 cm warning strips at 00:07.125.
INNER_LINE, CAR_LINE = 2.70, 6.00
HEAD = 2.22
LEFT, RIGHT = -2.24, 1.10
CEILING = 2.68


def facade_aperture(roots, entry, base):
    # In the previous facade the illustrated single leaf was part of several
    # opaque meshes. The recorded front is a pair. Preserve the fixed lights,
    # head and porch paving around the opening.
    axes = [Vector((entry.u.x,entry.u.y,0)),Vector((-entry.n.x,-entry.n.y,0)),Vector((0,0,1))]
    spans = [(-OUTER_WIDTH/2-.018,OUTER_WIDTH/2+.018),(-.33,.65),(-.011,HEAD+.025)]
    touched = []
    for obj in list(roots['H8'].children_recursive):
        if obj.type!='MESH' or obj.get('survey_level') or obj.get('survey_door_key'):
            continue
        if cut_prism(obj,Vector(base),axes,spans):
            touched.append(obj.name)
    return touched


def glazed_partition(s, line, width):
    # The two banks share an axis but their frames are physically independent.
    # Fixed sidelights and the transom are always opaque as requested.
    for lo,hi in ((LEFT,-width/2-.026),(width/2+.026,RIGHT)):
        span=hi-lo
        mid=(lo+hi)/2
        s.box("고정 측창",mid,line,.055,span,.042,HEAD-.055,"tint",block=True)
        s.box("고정 측창 밑틀",mid,line,.01,span,.082,.055,"metal")
    s.box("현관 고정 상인방",(LEFT+RIGHT)/2,line,HEAD+.048,RIGHT-LEFT,.075,CEILING-HEAD-.048,"tint")
    s.box("현관 고정 윗틀",(LEFT+RIGHT)/2,line,CEILING-.064,RIGHT-LEFT,.086,.065,"metal")


def warning_strip(s,v,width):
    # Dotted cross strips, photographed on both sides of each glass bank.
    s.box("문턱 점형 블록",0,v,.003,width,.28,.012,"yellow")
    cols=round(width/.065)
    for i in range(cols):
        u=(i+.5-cols/2)*width/cols
        for j in range(4):
            y=v+(j-1.5)*.064
            s.rod("점형 블록 돌기",(u,y,.015),(u,y,.021),.013,"yellow",sides=6)


def side_wall(s, x):
    side=1 if x==LEFT else -1
    for lo,hi in ((0,INNER_LINE),(INNER_LINE,CAR_LINE)):
        # The last jamb of the inner bank is close to the side returns.
        span=hi-lo
        s.box("실내 측면 고정창",x,(lo+hi)/2,.065,.082,span,CEILING-.065,"pane")
        for v in (lo,(lo+hi)/2):
            s.box("측창 알루미늄 문선",x+side*.045,v,.035,.032,.048,CEILING-.035,"metal")
    s.box("유리벽 밑 걸레받이",x+side*.044,CAR_LINE/2,.006,.034,CAR_LINE,.096,"steel")


def lift_wall(s, plan):
    # 8호관엘베입구와계단 00:05.75 and 00:11: the lift jamb is centred
    # on the entrance sight line. A stainless fire box and call controls sit
    # immediately to its right; the window extends up to this rear return.
    opening=.98
    for lo,hi in ((LEFT,-opening/2),(opening/2,RIGHT)):
        s.box("승강기 짙은 후면 벽",(lo+hi)/2,CAR_LINE,0,hi-lo,.11,CEILING,"darkstone")
    s.box("승강기 출입구 윗벽",0,CAR_LINE,2.12,opening,.11,CEILING-2.12,"darkstone")
    s.box("전실 소화전",.825,CAR_LINE-.073,.30,.39,.055,.79,"metal")
    s.box("소화전 안내 패널",.825,CAR_LINE-.108,.875,.31,.015,.177,"sign_white")
    s.rod("소화전 표시등",(.825,CAR_LINE-.125,.978),(.825,CAR_LINE-.137,.978),.035,"red",sides=14)
    s.box("저위 호출부",.58,CAR_LINE-.086,.89,.115,.036,.224,"metal")
    add_car(s,plan,0,CAR_LINE,'S',opening=opening,head=2.12)


def apply_field_lobby(roots):
    owner=roots['H8']
    e=Entry(owner)
    # The field paving is lower than the fourth tread. The door uses the
    # surveyed top tread's +0.38 m plane, aligned to its exterior tactile run.
    base=e.xyz(e.width*.757,e.front+.11,.38)
    angle=math.degrees(math.atan2(e.u.y,e.u.x))
    s=Space(roots,'H8','8호관 운동장층 방풍실과 승강장',base,angle,LEVEL)
    contacts=facade_aperture(roots,e,base)
    apply_field_porch(roots,e)
    # 00:05–11. No side corridor appeared in the footage. The small lobby
    # dimensions are estimated from the receding doorframes and tactile tiles.
    s.rects=[[LEFT,0,RIGHT,CAR_LINE]]
    s.h=CEILING
    s.face("승강장 바닥",[(LEFT,0,0),(RIGHT,0,0),(RIGHT,CAR_LINE,0),(LEFT,CAR_LINE,0)],"atrium_floor")
    s.face("전실 천장",[(LEFT,0,CEILING),(LEFT,CAR_LINE,CEILING),
                     (RIGHT,CAR_LINE,CEILING),(RIGHT,0,CEILING)],"steel")
    for x in (LEFT,RIGHT):
        side_wall(s,x)
    for v,w in ((0,OUTER_WIDTH),(INNER_LINE,INNER_WIDTH)):
        glazed_partition(s,v,w)
    first=frame(s,0,0,(0,1),OUTER_WIDTH,HEAD,FIELD_ENTRY,"inner","glass",True)
    second=frame(s,0,INNER_LINE,(0,1),INNER_WIDTH,HEAD,VESTIBULE,"inner","glass",True)
    for v in (.34,INNER_LINE-.32,INNER_LINE+.32,CAR_LINE-.49):
        warning_strip(s,v,1.55 if v<CAR_LINE-1 else .65)
    for v in (.90,3.70,5.12):
        recessed_light(s,-.22,v,CEILING-.012)
    yaw=math.atan2(e.n.x,e.n.y)
    plane=[base[0],base[2],-base[1],yaw]
    start=s.world(0,-2.28,0)
    first.update(category='building',label="8호관 운동장층 현관",area="h8",
                 at=[0,.77,90],out=[start[0],start[2],-start[1],yaw],radius=2.45,
                 outer=plane,outerWidth=OUTER_WIDTH,outerApproach=3.05)
    second['category']='building'
    plan=dict(id=LEVEL,origin=base,angle=s.angle,height=s.h,label="8호관 4층 운동장층 승강장",
              photos="58",sources=["8호관엘베입구와계단.mp4","8호관엘베내부.mp4"],
              rects=s.rects,blocks=s.blocks,treads=s.treads,spawn=[0,.95,90],doors=[first],
              interiorDoors=[second],openAir=False,ceilings=[],floorLevels=[],views={})
    lift_wall(s,plan)
    s.finish()
    anchor=next(o for o in owner.children if o.get("survey_level")==LEVEL and o.get("부위","").endswith(" · 승강장 바닥"))
    anchor['survey_plan']=json.dumps(plan,ensure_ascii=False,separators=(',',':'))
    exterior=Space(roots,'H8','8호관 운동장 외부 현관',base,angle)
    frame(exterior,0,0,(0,-1),OUTER_WIDTH,HEAD,FIELD_ENTRY,"outer","glass",True)
    exterior.finish()
    return contacts
