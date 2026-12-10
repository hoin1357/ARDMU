"""The street lobby and the auditorium foyer as visible in photos 69–81."""
import math

from survey_geometry import Space
from survey_interiors import (bench, door, finish, flight, glazed_panel, horizontal_bar,
                             outside, recessed_light)
from survey_h8_shops import build_shops
from survey_h8_waiting import WAITING_CEILINGS, WAITING_RECTS, build_waiting
from photo_h8_blue_bench_e import smooth_cap_normals


def overhead_gallery(s):
    # Both faces of the screen appear in 70 and 78. The street-side LED is
    # wider. The metal balustrade stands in front of a real shallow upper bay.
    u=8.34
    for side,v in enumerate((-1.98,1.94)):
        door(s,u,v,(-1,0),3.18,2.36,key="로비 유리문",passage_id=("h8-lobby-a","h8-lobby-b")[side],
             opened=side==1)
        for end in (-1,1):
            s.box("로비 가로대 기둥",u,v+end*1.59,0,.42,.105,2.76,"steel")
        glazed_panel(s,"로비문 상부 유리",(u,v-1.58),(u,v+1.58),2.37,2.70,pane="glass",bar=.044)
        s.box("비상구 표시 등",u,v,2.54,.14,.27,.17,"green")
    for v,w in [(-3.70,.40),(0,.70),(3.78,.53)]:
        s.box("전광판 아래 기둥",u,v,0,.50,w,2.80,"concrete",block=True)
    # Near the doors the photographed balcony floor is a generous reveal.
    s.box("전광판 아래 깊은 처마",u-.32,.04,2.71,1.30,7.86,.17,"white")
    s.box("전광판 벽 띠",u,.04,2.86,.62,7.86,.99,"lounge_back")
    s.box("전광판 LED 케이스",u-.36,.03,2.82,.13,7.76,1.22,"black")
    s.panel("로비 대형 전광판",u-.431,.03,2.87,7.65,1.12,(-1,0),"event")
    s.box("강당쪽 전광판 케이스",u+.35,.03,2.79,.13,5.05,1.36,"black")
    s.panel("강당 로비 G-valley 화면",u+.425,.03,2.84,4.94,1.26,(1,0),"gv")
    s.box("위층 유리창 뒤 보이는 바닥",u,.03,3.87,2.32,7.81,.16,"stone")
    for v in (-3.76,-.03,3.78):
        s.box("상부 창 사이 구조 기둥",u,v,4.01,.52,.39,1.85,"concrete")
    for v in (-3.53,-2.66,-1.79,-.92,.20,1.08,1.96,2.84):
        glazed_panel(s,"전광판 위 투명창",(u+.29,v),(u+.29,v+.85),4.045,5.77,
                     frame="steel",pane="glass",bar=.031)
    for j in range(8):
        v=-3.70+j*1.045
        s.rod("위층 로비 난간 기둥",(u-.96,v,4.01),(u-.96,v,4.99),.025,"metal")
    for z in (4.25,4.52,4.78,5.00):
        s.rod("위층 로비 난간",(u-.96,-3.70,z),(u-.96,3.66,z),.023,"metal")
    for v in (-3.10,-1.12,1.10,3.05):
        recessed_light(s,u-.74,v,2.71)
        recessed_light(s,u-.44,v,5.89)


def stair_lobby(s):
    # Photo 81. Two red/white panels straddle the stair. The left glass door
    # belongs to the enclosed dark side bay, with its interior out of shot.
    flight(s,3.42,-5.04,13,2.63,along="-v",rise=.153,run=.294,finish="stone")
    for sign in (-1,1):
        u=3.42+sign*1.93
        s.box("계단 옆 경고판",u,-7.20,.54,.96,.073,1.13,"chalk")
        for j in range(-1,7):
            x=-.48+j*.20
            # Clip the painted diagonal to the four edges of the board.
            def corner(z,a):return min(.48,max(-.48,x+.30*z+a))
            s.face("경고판 붉은 사선",[(u+corner(0,0),-7.158,.545),(u+corner(0,.088),-7.158,.545),
                       (u+corner(1,.088),-7.158,1.665),(u+corner(1,0),-7.158,1.665)],"red")
        for dx in (-.42,.42):
            s.rod("경고판 세로 다리",(u+dx,-7.21,.07),(u+dx,-7.21,1.69),.017,"chalk")
            for a in (-1,1):s.rod("경고판 받침대",(u+dx,-7.21,.26),(u+dx+a*.13,-7.12,.035),.014,"chalk")
    for u in (1.66,5.18):
        s.rod("층 안내판 현수봉",(u,-5.68,2.56),(u,-5.68,3.30),.011,"steel")
    s.box("계단 상부 길안내 틀",3.42,-5.68,2.35,3.96,.068,.23,"steel")
    s.panel("계단 상부 1F 길안내",3.42,-5.639,2.36,3.91,.213,(0,1),"h8f1_stair_sign")
    # Above the landing, actual diffusing glass, a shallow reveal and daylight.
    for u in (2.19,2.79,3.39,3.99,4.59):
        glazed_panel(s,"계단참 외부 고정창",(u,-9.369),(u+.59,-9.369),2.00,3.58,
                     pane="glass",frame="steel",bar=.036)
    s.box("계단참 외부 채광",3.65,-9.395,2.02,2.96,.02,1.54,"chalk")
    s.box("계단참 창 윗벽",3.60,-9.361,3.58,3.04,.16,.79,"concrete")
    # Left silver glass assembly and right stainless-steel three-bin row.
    glazed_panel(s,"계단 왼쪽 실버 유리문",(6.38,-5.06),(8.32,-5.06),.055,2.58,
                 pane="tint",bar=.059)
    s.box("계단 유리문 가운뎃틀",7.34,-5.001,.06,.045,.07,2.49,"metal")
    for u in (7.21,7.49):
        s.rod("유리문 긴 손잡이",(u,-4.936,.79),(u,-4.936,1.39),.020,"metal")
    for k in range(3):
        u=.80+k*.319
        s.box("계단 옆 분리수거함",u,-4.86,.095,.307,.395,.63,"metal",block=True)
        s.box("분리수거함 검은 윗면",u,-4.86,.715,.316,.399,.023,"black")
        s.box("분리수거함 투입구",u,-4.82,.737,.18,.12,.009,"darkstone")
        for dx in (-.10,.10):
            s.rod("분리수거함 다리",(u+dx,-4.70,.01),(u+dx,-4.70,.095),.014,"metal")
    s.box("계단 옆 벽 점검함",.60,-4.92,.66,.40,.06,1.02,"metal")
    s.rod("점검함 적색 램프",(.51,-4.884,1.42),(.51,-4.868,1.42),.039,"red")
    # Right wall and recess are present in both 79 and 81. Leave the path
    # across the lobby and the approach to the stair completely open.
    for u in (.31,6.32):
        s.box("계단 로비 모서리 기둥",u,-5.03,0,.32,.50,3.16,"concrete",block=True)


def auditorium_bank(s):
    # Photos 71 and 77 show the SAME collinear door bank, recessed under a
    # continuous beam. There is no standalone door wall across the foyer.
    for u in (12.83,17.20,21.57,25.94):
        for leaf in (-1,1):
            x=u+leaf*.76
            s.box("강당 닫힌 나무 문짝",x,3.94,.045,1.50,.095,2.18,"wood")
            for a in (-1,1):s.box("강당 나무문 측면틀",x+a*.75,3.882,.035,.029,.066,2.23,"steel")
            if u == 17.20:
                # Only the two pairs immediately below the auditorium sign.
                # Sign offset is per *pair*, measured relative to its existing width.
                s.box("강당 중앙 목재문 표찰",x+.19,3.878,1.425,.174,.012,.157,"white")
                for du in (-.061,.061):
                    t=x+du
                    s.rod("강당 중앙 목재문 당김봉",(t,3.808,.700),(t,3.808,1.178),.012,"steel")
                    for low,high in ((.620,.700),(1.178,1.245)):
                        s.rod("강당 중앙 목재문 당김봉 끝",(t,3.808,low),(t,3.808,high),.015,"black")
                    for z in (.727,1.145):
                        s.rod("강당 중앙 목재문 당김봉 지지",(t,3.808,z),(t,3.892,z),.010,"steel")
            else:
                s.box("강당 문 위 표찰",x,3.878,1.50,.13,.012,.097,"white")
                for shove in (-.044,.044):
                    s.rod("강당 검은 당김 손잡이",(x+shove,3.81,.92),(x+shove,3.81,1.23),.021,"black")
                for z in (.92,1.23):s.rod("강당 손잡이 지지",(x,3.82,z),(x,3.89,z),.021,"steel")
        s.box("강당 문틀 상단",u,3.91,2.24,3.07,.16,.065,"metal")
    for u in (10.645,15.015,19.385,23.755,28.125):
        s.box("강당 열 사각 기둥",u,2.91,0,.414,.74,2.69,"concrete",block=True)
        s.box("강당 문 위 방향 스피커",u,2.51,2.47,.28,.19,.105,"black")
    s.box("강당 현관 연속 인방",19.39,3.26,2.57,17.92,1.60,.69,"concrete")
    s.panel("강당 돌출 글자",17.20,2.449,2.71,.83,.23,(0,-1),"auditorium")
    for i in range(22):
        u=10.76+i*.82
        s.rod("강당 원형 환기구 테두리",(u,2.449,3.09),(u,2.496,3.09),.103,"chalk",sides=16)
        s.rod("강당 환기구 안쪽",(u,2.438,3.09),(u,2.448,3.09),.071,"steel",sides=16)
        s.rod("강당 환기구 어두운 중심",(u,2.431,3.09),(u,2.438,3.09),.041,"black",sides=14)
    # Parked green kick scooters are directly visible at the end of the bank in 77.
    for j in range(4):
        x=14.07+j*.19
        s.box("강당 앞 킥보드 발판",x,3.58,.10,.10,.43,.057,"green")
        s.rod("킥보드 세로 손잡이",(x,3.42,.10),(x,3.53,.84),.018,"steel")
        s.rod("킥보드 손잡이",(x-.092,3.53,.84),(x+.092,3.53,.84),.021,"green")
        for v in (3.40,3.75):
            s.rod("킥보드 바퀴",(x-.026,v,.077),(x+.026,v,.077),.064,"black")


def upper_gallery(s):
    # Two opposing half-flights, joined by a level turning landing. Only the
    # stair, railing and open gallery visible at the far end of 71 are included.
    for f,(u,start,direction,base) in enumerate(((30.40,3.90,-1,0),(31.56,.72,1,1.52))):
        for i in range(10):
            v=start+direction*(i+.5)*.308
            z=base+(i+1)*.152
            s.box("강당 끝 반층 계단 디딤판",u,v,z-.152,1.12,.308,.152,"stone")
            s.treads.append([u-.56,v-.154,u+.56,v+.154,z])
        for x in (u-.564,u+.564):
            longitudinal=[(x,start,base),(x,start+direction*3.08,base+1.52),
                          (x,start+direction*3.08,base+1.31),(x,start,base-.21)]
            s.face("반층 계단 측판",longitudinal,"base")
        x=u-.53
        for h in (.57,.88):s.rod("강당 반층 계단 손스침",(x,start,base+h),(x,start+direction*3.08,base+1.52+h),.026,"metal")
        for i in (0,3,6,9):
            v=start+direction*(i+.5)*.308
            s.rod("강당 계단 난간 기둥",(x,v,base+(i+1)*.152),(x,v,base+.90+(i+.5)*.152),.020,"metal")
    s.box("강당 끝 꺾임참",30.98,.47,1.35,2.28,.72,.17,"base")
    s.treads.append([29.84,.11,32.12,.83,1.52])
    s.box("강당 끝 위층 참",32.17,1.83,2.84,1.18,4.21,.20,"stone")
    s.treads.append([31.58,-.275,32.76,3.935,3.04])
    for v in (-.22,.58,1.37,2.13):
        s.rod("강당 갤러리 난간 기둥",(31.56,v,3.04),(31.56,v,4.00),.021,"metal")
    for h in (3.32,3.61,3.98):
        s.rod("강당 갤러리 수평 난간",(31.56,-.23,h),(31.56,2.18,h),.022,"metal")
    # The narrow clerestory above the landing has true glazing and white roomside
    # reveals. A daylight diffuser sits at its measured visible depth.
    for v in (.10,1.06,2.02,2.98):
        glazed_panel(s,"강당 끝 갤러리 고정창",(32.79,v),(32.79,v+.93),3.90,5.67,
                     frame="metal",pane="glass",bar=.025)
    s.box("강당 끝 유리 안 보이는 흰 채광면",32.90,1.98,3.92,.026,3.83,1.72,"white")
    s.box("갤러리 천장 들보",31.96,1.92,4.95,1.89,4.08,.34,"white")
    for v in (.14,3.91):s.box("갤러리 끝 모서리 기둥",32.24,v,2.99,.52,.18,2.83,"white")
    # From the aisle the same gallery's white header and railing continue
    # across the far white wall of the waiting bay, above its ground-floor entry.
    s.box("갤러리 흰 가로보",33.63,-1.82,4.97,.85,3.78,.36,"white")
    s.box("갤러리 끝 통로 바닥",33.92,-1.82,2.85,1.25,3.80,.19,"stone")
    for v in (-3.61,-2.73,-1.86,-.97,-.09):
        s.rod("갤러리 건너편 난간 기둥",(33.23,v,3.04),(33.23,v,4.),.021,"metal")
    for z in (3.32,3.59,3.98):
        s.rod("갤러리 건너편 난간",(33.23,-3.63,z),(33.23,.03,z),.021,"metal")
    for v in (-3.55,-2.63,-1.71,-.79):
        glazed_panel(s,"갤러리 끝 상부 유리",(34.12,v),(34.12,v+.86),4.11,5.69,
                     frame="chalk",pane="glass",bar=.028)
    for v in (-2.69,-.85):
        recessed_light(s,33.71,v,5.84)
    s.box("계단 아래 화단 돌턱",30.44,.88,.008,1.84,.60,.26,"stone",block=True)
    for i in range(24):
        t=i*2.40
        x=30.44+.61*math.cos(t);y=.88+.18*math.sin(t);z=.54+.29*(i%6)/5
        s.rod("계단 아래 잎줄기",(x,y,.26),(x+.08*math.cos(t),y+.07*math.sin(t),z),.009,"green",sides=4)
        s.face("계단 아래 잎",[(x,y,.36),(x+.11*math.cos(t)+.043,y+.11*math.sin(t),z),
                               (x+.21*math.cos(t),y+.21*math.sin(t),z+.07),
                               (x+.11*math.cos(t)-.043,y+.11*math.sin(t),z+.012)],"leaf")


def hall_finishes(s):
    # Individual boards carry successive thirds of the same printed timeline.
    # The photographed span is a single strip. No repeated introductory picture.
    start,end=16.15,28.45
    for i in range(3):
        w=(end-start)/3
        u=end-(i+.5)*w
        s.box("연혁판 알루미늄 틀",u,-3.591,.82,w,.056,1.39,"metal")
        s.panel("강당 홀 연혁 인쇄면",u,-3.558,.846,w-.018,1.35,(0,1),"h8f1_history_"+str(i+1))
    for i in range(8):
        u=10.70+i*2.72
        s.box("강당 홀 천장 횡보",u,.2,5.50,.48,7.78,.40,"white")
        for v in (-2.92,-.64,1.88):
            recessed_light(s,u+.91,v,5.883)
        # Narrow reflected uplight along the beam, not large luminous skylight panels.
        s.box("강당 천장 간접 조명",u-.254,.20,5.83,.023,7.51,.043,"light")
    for z in (3.21,4.76):
        for v in (-3.631,4.025):
            s.box("강당 콘크리트 수평 줄눈",21.4,v,z,22.74,.012,.014,"base")
    for v in (-2.8,-.88,1.05,3.05):
        for u in (-.27,1.44):recessed_light(s,u,v,3.22)
    for u in (2.1,4.45,6.61):
        for v in (-4.21,-2.70):recessed_light(s,u,v,3.22)
    for u,v in ((3.28,-1.14),(7.66,-3.56)):
        s.box("로비 광장 기둥",u,v,0,.60,.60,5.87,"concrete",block=True)
    s.box("키오스크 받침",7.64,-4.02,.02,.49,.44,.07,"darkstone")
    s.box("키오스크 금속 본체",7.64,-4.02,.09,.38,.39,1.49,"white",block=True)
    s.box("키오스크 화면 테두리",7.436,-4.02,.91,.029,.33,.55,"red")
    s.panel("키오스크 화면",7.415,-4.02,.96,.27,.42,(-1,0),"aqua")


def build_ground(roots):
    s=Space(roots,"H8","8호관 1층 강당 홀과 로비",(-104,39.8,-.72),77,"inside8f1")
    rooms=[[-1,-5.1,8.4,4.2],[8.4,-3.7,33,4.1],[.31,-9.47,6.47,-5.1],
           [3,4.2,7.4,7.2],[-.90,4.2,3.65,7.35],[7.4,4.2,8.70,7.20],
           [3.70,7.2,7.5,10.55],*WAITING_RECTS]
    ceilings=[[-1,-5.1,1.90,4.2,3.23],[1.90,-5.1,8.4,-2.60,3.23],
              [.31,-9.47,6.47,-5.1,4.36],[-1,4.2,8.70,10.55,2.87],*WAITING_CEILINGS]
    s.shell(rooms,"stone","concrete","chalk",5.90,ceilings=ceilings)
    door(s,-.82,.08,(1,0),3.88,2.56,key="8호관 로비 바깥 유리문",passage_id="h8-street")
    build_shops(s)
    stair_lobby(s)
    overhead_gallery(s)
    auditorium_bank(s)
    upper_gallery(s)
    build_waiting(s)
    hall_finishes(s)
    finish(s,[.65,-.2,0],[outside("8호관 1층 서문",[.56,0,0],[-105,-.75,-39.05,math.pi-.22],2.45,"h8street")],
           "69–81","8호관 1층 로비·강당 홀")
    smooth_cap_normals(s)
