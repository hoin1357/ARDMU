"""Only photographed rooms, corridor runs and thresholds. No inferred classroom plans."""
import json
import math
from survey_geometry import Space


from survey_views import VIEWS


def horizontal_bar(s, label, p, q, z, width, height, mat):
    """Rectangular frame section between two points in the horizontal plane."""
    dx,dy=q[0]-p[0],q[1]-p[1]
    length=math.hypot(dx,dy)
    vx,vy=-dy*width/(2*length),dx*width/(2*length)
    outline=[(p[0]-vx,p[1]-vy),(q[0]-vx,q[1]-vy),
             (q[0]+vx,q[1]+vy),(p[0]+vx,p[1]+vy)]
    bottom=[(*xy,z) for xy in outline]
    top=[(*xy,z+height) for xy in outline]
    s.face(label,bottom[::-1],mat)
    s.face(label,top,mat)
    for i in range(4):
        j=(i+1)%4
        s.face(label,[bottom[i],bottom[j],top[j],top[i]],mat)


def glazed_panel(s,key,p,q,base,top,frame="metal",pane="glass",bar=.045):
    horizontal_bar(s,key,p,q,base,bar*1.4,bar,frame)
    horizontal_bar(s,key,p,q,top-bar,bar*1.4,bar,frame)
    for x,y in (p,q):
        s.box(key,x,y,base,bar,bar,top-base,frame)
    s.face(key,[(*p,base+bar),(*q,base+bar),(*q,top-bar),(*p,top-bar)],pane)


def recessed_light(s,u,v,h):
    s.rod("매입등 테두리",(u,v,h-.035),(u,v,h),.069,"metal",sides=12)
    s.rod("매입등 확산판",(u,v,h-.038),(u,v,h-.035),.054,"light",sides=12)


def lift_door(s,u,v,normal,width=1.52):
    nx,ny=normal
    rx,ry=-ny,nx
    def jamb(offset,z,w,d,h,mat):
        s.box("승강기 문틀과 도어",u+rx*offset,v+ry*offset,z,w if ny else d,d if ny else w,h,mat)
    jamb(0,.025,width+.19,.13,2.20,"steel")
    for offset in (-width/2-.04,width/2+.04):jamb(offset,0,.073,.23,2.23,"metal")
    jamb(0,2.15,width+.16,.23,.08,"metal")
    for offset in (-width*.25,width*.25):
        s.panel("승강기 스테인리스 문짝",u+nx*.072+rx*offset,v+ny*.072+ry*offset,
                .06,width/2-.014,2.08,normal,"metal")
    px=u+rx*(width/2+.21);py=v+ry*(width/2+.21)
    s.box("승강기 호출판",px,py,1.0,.136 if ny else .115,.115 if ny else .136,.29,"steel")
    for i in range(2):
        z=1.085+i*.082
        s.rod("호출 버튼",(px+nx*.06,py+ny*.06,z),(px+nx*.072,py+ny*.072,z),.025,"metal")
    s.panel("승강기 위치 표시창",u+nx*.12,v+ny*.12,2.27,.29,.091,normal,"black")


def door(s, u, v, normal, width=2, height=2.32, leaf="pane", key="유리 출입문", glass=True, view=None,
         *,passage_id=None,opened=False,motion="swing",leaves=2,sill=0):
    from survey_doors import moving_door
    if moving_door(s,u,v,normal,width,height,leaf,glass,passage_id,opened,motion,leaves,sill):
        return
    nx,ny=normal
    def piece(name,offset,z,w,d,h,mat):
        s.box(name,u-ny*offset,v+nx*offset,z,w if ny else d,d if ny else w,h,mat)
    piece(key,0,.03,width,.12,height,leaf)
    if view:
        s.panel(key,u+nx*.067,v+ny*.067,.065,width-.06,height-.075,normal,view)
    for offset in (-width/2,0,width/2):
        piece(key,offset,0,.045,.17,height+.07,"metal")
    for z in (.04,height):
        piece(key,0,z,width+.1,.17,.05,"metal")
    if glass and not view:
        piece(key,0,.96,width,.148,.055,"metal")
    for offset in (-.13,.13):
        s.rod("손잡이",(u-ny*offset+nx*.105,v+nx*offset+ny*.105,.83),
              (u-ny*offset+nx*.105,v+nx*offset+ny*.105,1.13),.017,"steel")


def window(s, u, v, normal, width, z=.78, h=1.17, key="관찰창"):
    nx,ny=normal
    s.box(key,u,v,z,width+.1 if ny else .13,.13 if ny else width+.1,h+.09,"metal")
    s.panel(key,u+nx*.072,v+ny*.072,z+.045,width,h-.005,normal,"tint")
    s.panel(key,u+nx*.078,v+ny*.078,z+.07,.035,h-.09,normal,"metal")


def run_lights(s, ranges, v, z, mat="light"):
    for u in ranges:
        s.box("천장 조명",u,v,z,2.15,.075,.045,mat)


def flight(s,u,v,count,width=2.2,along="v",rise=.16,run=.31,finish="darkstone"):
    """Tops are also used as the exact stepped walking surface in the viewer."""
    direction=-1 if along=="-v" else 1
    for i in range(count):
        a = u+(i+.5)*run if along=="u" else u
        b = v if along=="u" else v+direction*(i+.5)*run
        w,d=(run,width) if along=="u" else (width,run)
        top=(i+1)*rise
        s.box("계단 디딤판",a,b,0,w,d,top,finish)
        edge=(a-w/2+.029,b) if along=="u" else (a,b-direction*(d/2-.029))
        s.box("미끄럼 방지 띠",*edge,top,.052 if along=="u" else w,d if along=="u" else .052,.012,"yellow" if i in (0,count-1) else "base")
        s.treads.append([a-w/2,b-d/2,a+w/2,b+d/2,top])
    for side in (-1,1):
        def pt(t):
            return ((u+t*run,v+side*(width/2-.05),.85+t*rise) if along=="u" else
                    (u+side*(width/2-.05),v+direction*t*run,.85+t*rise))
        s.rod("계단 손잡이",pt(0),pt(count),.036,"metal")
        for j in range(0,count,3):
            x,y,z=pt(j+.25)
            s.rod("계단 난간",(x,y,z-.73),(x,y,z),.022,"steel")
    if along!="u":
        end=v+direction*count*run
        rooms=[r for r in s.rects if r[0]<u<r[2] and r[1]<=end<=r[3]]
        limit=max((r[3] for r in rooms),default=end) if direction>0 else min((r[1] for r in rooms),default=end)
        if abs(limit-end)>.02:
            top=count*rise
            s.box("사진에 보이는 계단참",u,(end+limit)/2,top-.14,width,abs(limit-end),.14,"stone")
            s.treads.append([u-width/2,min(end,limit),u+width/2,max(end,limit),top])


def bench(s,u,v,w,d,seat="wood"):
    s.box("벤치 받침",u,v,.01,w-.25,d-.15,.34,"darkstone",block=True)
    s.box("벤치 좌판",u,v,.35,w,d,.14,seat,block=True)


def finish(s, spawn, portals, photos, label,open_air=False):
    from survey_doors import outdoor_specs
    interior_doors=outdoor_specs(s,portals)
    s.finish()
    anchor=next(o for o in s.root.children if o.get("survey_level")==s.level and "바닥" in o["부위"])
    plan=dict(id=s.level,label=label,photos=photos,origin=s.origin,angle=s.angle,height=s.h,
              rects=s.rects,blocks=s.blocks,treads=s.treads,spawn=spawn,doors=portals,openAir=open_air,
              ceilings=s.ceilings,floorLevels=s.floor_levels,interiorDoors=interior_doors,views=VIEWS[s.level])
    anchor["survey_plan"]=json.dumps(plan,ensure_ascii=False,separators=(",",":"))
    s.root["room_enabled"]=True
    s.root["access_mode"]="photographed_sections"
    s.root["실내 상태"]="현장 사진에 찍힌 구간만 구현. 층과 촬영 방향은 사용자 정정 기준."


def outside(label, at, target, radius=2.3, area="main",key=None,opening=None):
    # at = local U,V and inward heading. target = outdoor Three X,Y,Z and outward yaw.
    result=dict(label=label,at=at,out=target,radius=radius,area=area)
    if key:result["key"]=key
    if opening:result["opening"]=opening
    return result


def hall3(roots):
    s=Space(roots,"H3","3호관 사진 복도",(9.5,78.1,12.53),level="inside3")
    # Enter from the plaza and look toward #15. The west (left) run turns
    # toward the door under the photographed 3/4 bridge, facing the path to 5.
    s.shell([[-47.6,-1.5,48,1.5],[-47.6,1.5,-44.6,5.03],[-51.04,2.37,-44.6,5.03],
             [-3.6,-12.7,3.6,11.5],[11,1.5,15.1,8.25],[32.9,1.5,42.1,2.65]],
            ceilings=[[11,1.5,15.1,8.25,4.34]])
    for u in range(-21,47,4):
        s.box("장축 복도 횡방향 선등",u,0,3.040,.145,1.81,.044,"light")
    for v in [-9,-4,4,9]:
        s.box("현관 조명",0,v,3.03,.08,1.9,.035,"light")
    for v,n in [(-12.55,(0,1)),(11.34,(0,-1))]:
        if v<0:
            for u,pid in [(1.65,"h3-plaza"),(-1.65,"h3-plaza-left")]:
                door(s,u,v,n,2.82,passage_id=pid)
                s.panel("출입구 표시",u,v+.107,2.48,.49,.17,n,"exit")
                s.box("유리문 앞 매트",u,-11.93,.004,2.30,.74,.012,"black")
            s.box("정문 가운데 흰 기둥",0,v,.0,.48,.34,3.06,"white",block=True)
        else:
            door(s,0,v,n,5.9,passage_id="h3-rear")
            s.panel("출입구 표시",0,v+n[1]*.105,2.48,.75,.22,n,"exit")
        s.box("현관 바닥 띠",0,v-n[1]*-.67,.008,6.7,.38,.014,"darkstone")
    s.panel("113–114 안내",0,3.03,2.47,1.53,.32,(0,-1),"hall3")
    s.box("안내판 지지",0,3.06,2.8,.04,.04,.28,"steel")
    for v in (2.9,6.1,9.3):
        for u in (-3.51,3.51):
            s.box("현관 복도 검은 테두리",u,v,.12,.115,.14,2.84,"black")
        s.box("현관 복도 검은 테두리",0,v,2.88,7.12,.14,.096,"black")
        s.box("현관 바닥 석재 띠",0,v,.002,7.04,.108,.005,"darkstone")
        for u in (-2.05,2.05):recessed_light(s,u,v-.45,3.088)
    for v in (4.7,7.75):
        s.panel("현관 옆 게시물",3.51,v,.94,1.16,1.37,(-1,0),"h3_board")
        s.box("현관 액자 테두리",-3.50,v,.91,.09,1.12,1.42,"metal")
        s.panel("현관 액자",-3.445,v,.96,1.04,1.32,(1,0),"h3_board")
    door(s,47.84,0,(-1,0),2.52,passage_id="h3-east")
    door(s,-50.86,3.70,(1,0),1.70,2.27,key="5호관 방향 연결통로 유리문",passage_id="h3-west")
    for u in (-27,-32,-37,-42,-46):
        s.box("서측 복도 선조명",u,0,3.02,.085,1.92,.045,"light")
    s.box("연결통로 현관 선조명",-48.7,3.7,3.02,.08,1.48,.045,"light")
    s.panel("연결통로 출구 표시",-50.73,3.70,2.36,.46,.16,(1,0),"exit")
    from hall3_photo_details import corridor, observation_bays, blue_door_face, stair_landing
    observation_bays(s)
    door(s,44.6,1.34,(0,-1),2.38,leaf="blue",key="클린룸 파란 양개문",glass=False)
    blue_door_face(s)
    corridor(s)
    for u in [-18,-6,22,28]:
        door(s,u,-1.34,(0,1),.98,leaf="chalk",glass=False,key="사진 속 복도 문")
    for u in range(-19,47,8):
        s.box("복도 천장 환기판",u,.78,3.065,.46,.4,.027,"chalk")
        for i in range(6):
            s.box("환기판 루버",u,.645+i*.055,3.059,.37,.014,.008,"base")
    flight(s,13.05,1.8,11,2.9)
    stair_landing(s)
    finish(s,[0,-1.4,90],[
        outside("3호관 광장 쪽 동측 현관",[1.65,-11.35,90],[11.15,12.7,-62.4,math.pi],1.45,key="h3-plaza"),
        outside("3호관 광장 쪽 서측 현관",[-1.65,-11.35,90],[7.85,12.7,-62.4,math.pi],1.45,key="h3-plaza-left"),
        outside("3호관 뒤편 포장길",[0,10.15,-90],[9.5,12.65,-92.0,0],key="h3-rear"),
        outside("2호관 쪽 복도 끝",[46.7,0,180],[64.2,12.58,-78.1,math.pi/2],key="h3-east"),
        outside("5호관 방향 연결통로",[-49.75,3.7,0],[-43.35,12.68,-81.80,-math.pi/2],1.55,key="h3-west"),
    ],"14–21","3호관 중앙 복도")


def hall6(roots):
    from survey_hall6 import build
    build(roots)


def hall4(roots):
    s=Space(roots,"H4","4호관 중앙 로비",(-54.9,52.6,12.85),90,"inside4")
    s.shell([[-18,-1.48,30,1.48],[-4.4,-11.4,4.4,4],[-3.34,4,4.4,10.8],[-4.4,-4.5,5.1,3.4],
             [-10.6,1.48,-5.4,7.1],[27,-2.8,32.5,3.3]],"darkstone","white","black",3.35,
            ceilings=[[-3.34,4,1.45,10.8,4.73],[-10.6,1.48,-5.4,7.1,2.98]],
            floor_levels=[[1.45,4,4.4,10.8,-.48]])
    from hall34_details import hall4_wings, hall4_lobby_surfaces, hall4_fern
    from survey_showcase_props import stock_showcase, vending_front
    hall4_wings(s)
    hall4_lobby_surfaces(s)
    # Curved timber ribs fold from the ceiling down one side of the lobby (01,82,83).
    # Photo 82 has two distinct overhead fields: straight fins on the window
    # side and uninterrupted quarter-circle timber profiles above the display.
    for k in range(47):
        v=-10.85+k*.198
        s.box("로비 천장 나무살",-1.11,v,3.031,3.30,.057,.139,"wood")
        s.box("로비 벽 나무살",-3.29,v,.41,.14,.057,2.18,"wood")
        for j in range(8):
            t0=math.pi*j/16;t1=math.pi*(j+1)/16
            def pt(t,r,o):
                return (-2.76-r*math.sin(t),v+o,2.59+r*math.cos(t))
            lo,hi=.445,.584
            s.face("굽은 목재 루버",[pt(t0,lo,-.0285),pt(t1,lo,-.0285),pt(t1,lo,.0285),pt(t0,lo,.0285)],"wood")
            s.face("굽은 목재 루버",[pt(t0,hi,.0285),pt(t1,hi,.0285),pt(t1,hi,-.0285),pt(t0,hi,-.0285)],"wood")
            for side in (-.0285,.0285):
                q=[pt(t0,lo,side),pt(t1,lo,side),pt(t1,hi,side),pt(t0,hi,side)]
                s.face("굽은 목재 루버",q if side>0 else q[::-1],"wood")
    for i in range(23):
        u=.65+i*.153
        s.box("유리문 쪽 천장 직선 루버",u,-4.22,3.006,.040,13.18,.166,"chalk")
    for u in (1.35,3.12):
        s.box("루버 사이 선 조명",u,-4.22,2.99,.053,13.16,.032,"light")
    for v in [-7.6,-5.8,-4.0,-2.2]:
        s.rod("펜던트 줄",(-1,v,2.72),(-1,v,3.13),.012,"steel")
        # A faceted pendant made of offset rings preserves the photographed round silhouette.
        for j in range(9):
            a=math.pi*j/9; b=math.pi*(j+1)/9
            for i in range(12):
                def p(lat,lon):
                    return (-1+.235*math.sin(lat)*math.cos(lon),v+.235*math.sin(lat)*math.sin(lon),2.52+.235*math.cos(lat))
                t=2*math.pi*i/12; q=2*math.pi*(i+1)/12
                s.face("구형 펜던트",[p(a,t),p(b,t),p(b,q),p(a,q)],"lamp")
    # Photos 01 and 82 show two operating pairs surrounded by fixed glazing.
    s.aperture(0,-11.23,(0,1),7.90,0,2.74)
    door(s,-.83,-11.23,(0,1),1.58,2.34,passage_id="h4-plaza")
    door(s,.96,-11.23,(0,1),1.80,2.34,passage_id="h4-plaza-east")
    for a,b in [(-3.95,-2.79),(-2.79,-1.62),(1.86,2.91),(2.91,3.95)]:
        glazed_panel(s,"정문 양옆 고정유리",(a,-11.23),(b,-11.23),.016,2.34,bar=.033)
    for a,b in [(-3.95,-1.62),(-1.62,-.04),(.06,1.86),(1.86,3.95)]:
        glazed_panel(s,"정문 상부 고정유리",(a,-11.23),(b,-11.23),2.34,2.74,bar=.032)
    # The bench follows the showcase. Both photographed front door lanes
    # continue straight to the staircase without hitting its base.
    bench(s,-1.85,-5.25,1.10,1.10)
    bench(s,-2.04,-6.51,.62,1.56)
    s.box("벤치 위 화분",-1.85,-5.25,.49,.58,.56,.42,"darkstone",block=True)
    hall4_fern(s,-1.85,-5.25,.90)
    s.box("진열장 하부장",-2.81,-5.44,.08,.69,5.05,.22,"white",block=True)
    s.box("진열장 뒷면",-3.115,-5.44,.30,.046,5.04,1.52,"chalk")
    for i in range(6):
        s.box("진열장 앞 기둥",-2.46,-7.94+i, .26,.032,.036,1.57,"metal")
    for z in (.31,.69,1.08,1.45,1.79):
        s.box("진열장 유리 선반",-2.81,-5.44,z,.70,5.05,.019,"glass")
        s.box("진열장 선반 테두리",-2.46,-5.44,z,.026,5.05,.030,"metal")
    stock_showcase(s)
    glazed_panel(s,"진열장 투명 앞유리",(-2.445,-7.96),(-2.445,-2.92),.27,1.84,bar=.022)
    s.box("라운지 천장",-8,4.27,2.948,5.12,5.62,.043,"white")
    for v in (2.2,3.6,5.0,6.44):
        for u in (-9.40,-6.43):recessed_light(s,u,v,2.949)
    for u,v,w,d,mat in [(-8.95,3.53,1.12,.93,"orange"),(-7.77,3.53,1.20,.93,"yellow"),
                         (-8.38,4.59,2.3,.76,"darkstone"),(-8.04,6.38,2.05,.63,"darkstone")]:
        s.box("라운지 목재 좌대",u,v,.015,w-.034,d-.036,.326,"wood",block=True)
        s.box("라운지 패브릭 방석",u,v,.34,w,d,.105,mat,block=True)
    from hall4_glazing import lounge_bays, robotics_window
    lounge_bays(s)
    s.box("라운지 회색 뒷벽",-8,7.013,.02,5.12,.10,2.92,"lounge_back")
    s.box("로고 돌출벽",-8,6.903,.03,2.65,.19,2.91,"lounge_center")
    s.panel("라운지 벽 글자",-8,6.802,1.40,1.23,1.04,(0,-1),"lounge_logo")
    for offset,key in [(-1.13,"lounge_plaque_l"),(1.13,"lounge_plaque_r")]:
        s.panel("라운지 뒷벽 표찰",-8+offset,6.800,1.90,.23,.265,(0,-1),key)
    s.box("라운지 측면 나무 마감",-5.50,4.35,.01,.12,5.45,2.88,"wood")
    s.box("라운지 음료 기기",-5.68,3.95,0,.34,.94,2.04,"green",block=True)
    vending_front(s,"라운지 음료 기기",-5.86,3.95,.06,.88,1.93,(-1,0),"lounge")
    robotics_window(s)
    for u in [11.5,14.5]:
        s.box("엘리베이터 앞 청록 벽",u,1.37,.02,2.86,.14,2.96,"aqua")
        lift_door(s,u,1.24,(0,-1),1.57)
    door(s,32.34,0,(-1,0),3.37,passage_id="h4-lift")
    # The front door axis (u=0) reaches the ascending flight without a turn.
    # In #86 its right edge separates this flight from the lower glazed exit.
    flight(s,-.945,4,12,4.79)
    from hall34_routes import rear_landing
    rear_landing(s)
    door(s,2.75,10.64,(0,-1),2.44,2.32,passage_id="h4-field",sill=-.48)
    finish(s,[.74,-.15,-90],[
        outside("4호관 광장 쪽 정문 남측",[-.83,-9.99,90],[-41.75,12.9,-51.77,math.pi/2],1.35,key="h4-plaza"),
        outside("4호관 광장 쪽 정문 북측",[.96,-9.99,90],[-41.75,12.9,-53.56,math.pi/2],1.35,key="h4-plaza-east"),
        outside("4호관 운동장 쪽 후문",[2.75,9.42,-90],[-68.2,12.75,-55.35,-math.pi/2],2.6,"field",key="h4-field"),
        outside("4호관 엘리베이터 쪽 유리 현관",[31.1,0,180],[-54.8,12.75,-91.5,0],key="h4-lift"),
    ],"01, 04, 57, 82–87","4호관 중앙 로비")


def link1(roots):
    from survey_thresholds import parking_canopy
    parking_canopy(roots)


def hall8(roots):
    from survey_h8_ground import build_ground
    build_ground(roots)
    from survey_thresholds import upper8
    upper8(roots)


def apply(roots):
    hall3(roots)
    hall6(roots)
    hall4(roots)
    link1(roots)
    hall8(roots)
