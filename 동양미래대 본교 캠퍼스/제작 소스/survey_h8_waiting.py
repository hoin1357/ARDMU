"""Photographed part of the waiting area, glazed side corridor and gallery return (#73–76)."""
from survey_geometry import PALETTE
from photo_h8_blue_bench_e import caps as build_blue_caps_e
from survey_interiors import door, glazed_panel, horizontal_bar, recessed_light
from survey_h8_waiting_layout import WAITING_RECTS, WAITING_CEILINGS


def seat_row(s, u, v, count, colour, east=True, across_u=False, window_front_e=False, gallery_split=False):
    """Linked moulded seats with one shared steel beam and two T feet."""
    facing = 1 if east else -1
    pitch = .51 if gallery_split else .53
    seat_profile = [(.259,.45),(.24,.426),(.06,.414),(-.12,.422),
                    (-.181,.471),(-.207,.64),(-.242,.757),(-.272,.77)]
    name = "대기실 녹색 연결 의자" if colour == "waiting_green" else "창가 파랑 연결 의자"
    if gallery_split:
        if (u,v,count,colour,east,across_u) not in ((31.88,-.266,4,"waiting_green",False,True),(34.06,-.266,4,"waiting_green",False,True)):
            raise ValueError("Hall 8 green gallery seat anchor changed")
        name = "갤러리 연녹색 좌석 2틀 여섯 자리"
    def point(dx,dy,z):
        return (u-dy,v+dx,z) if across_u else (u+dx,v+dy,z)
    def box(label,x,y,z,w,d,h,mat):
        s.box(label,*point(x,y,z),d if across_u else w,w if across_u else d,h,mat)
    if window_front_e:
        if (u,v,count,colour,east,across_u)!=(38.20,-6.77,3,"waiting_blue",False,False):
            raise ValueError("First Hall 8 window seat anchor changed")
        build_blue_caps_e(s,u,v)
    for n in range(count):
        # Across-u frames run from right to left: skip the second for 2 / gap / 1 from the aisle.
        if gallery_split and n == 1: continue
        y = (n-(count-1)/2)*pitch
        for (x1,z1),(x2,z2) in (() if window_front_e else zip(seat_profile, seat_profile[1:])):
            top = [point(facing*x1,y-.233,z1),point(facing*x2,y-.233,z2),
                   point(facing*x2,y+.233,z2),point(facing*x1,y+.233,z1)]
            bottom = [(x,y0,z-.026) for x,y0,z in top]
            s.face(name, top, colour)
            s.face(name,bottom[::-1],colour)
            for a,b in ((0,1),(2,3)):
                s.face(name,[top[a],bottom[a],bottom[b],top[b]],colour)
        for x,z in (() if window_front_e else (seat_profile[0], seat_profile[-1])):
            box(name,x*facing,y,z-.023,.028,.466,.024,colour)
        box("연결의자 받침판",0,y,.337,.34,.26,.068,"steel")
    box("의자 공통 강재 가로대",0,0,.295,.09,count*pitch-.09,.09,"steel")
    for y in (-(count*.5-.54)*pitch,(count*.5-.54)*pitch):
        box("의자 금속 다리",0,y,.055,.068,.072,.245,"metal")
        box("의자 바닥 T자발",0,y,.015,.45,.078,.045,"steel")
    dx,dy=(count*pitch*.5,.272) if across_u else (.272,count*pitch*.5)
    if gallery_split:
        # Ground footprint includes the original seat lip and rear edge, not the upper landing.
        s.blocks.append([u-dx,v-.274,u+dx,v+.287,.015,.772])
    else:
        s.blocks.append([u-dx,v-dy,u+dx,v+dy,.015,.77])


def fire_cabinet(s,u,v,normal):
    nx,ny=normal
    def box(label,offset,z,w,d,h,finish,protrude):
        x=u+nx*protrude-ny*offset
        y=v+ny*protrude+nx*offset
        s.box(label,x,y,z,w if ny else d,d if ny else w,h,finish)
    box("매립 소화전 금속 틀",0,.28,.68,.049,1.12,"metal",.022)
    box("소화전 하부 여닫이 패널",0,.305,.623,.017,.798,"base",.054)
    box("소화전 상부 경보함",0,1.116,.622,.022,.253,"metal",.054)
    for side,r in ((-.14,.063),(.042,.032)):
        x=u-ny*side;y=v+nx*side
        p=(x+nx*.071,y+ny*.071,1.246)
        q=(x+nx*.099,y+ny*.099,1.246)
        s.rod("소화전 경보벨과 표시등",p,q,r,"red",sides=14)
    box("소화전 작은 손잡이",-.198,.694,.026,.043,.084,"metal",.084)
    box("소화전 하부 인쇄 안내",.144,.935,.17,.007,.089,"poster",.067)
    x=u-ny*.55;y=v+nx*.55
    s.box("소화전 옆 연락기",x+nx*.045,y+ny*.045,1.02,.185 if ny else .07,.07 if ny else .185,.30,"chalk")
    s.panel("연락기 화면",x+nx*.083,y+ny*.083,1.129,.116,.077,normal,"tint")


def bins(s):
    # Three brushed-metal bins together in both the oblique and front views.
    for i in range(3):
        v=-2.09-i*.403
        s.box("갤러리 분리수거통",35.42,v,.091,.45,.39,.637,"metal",block=True)
        s.box("분리수거통 윗판",35.42,v,.73,.45,.393,.038,"metal")
        s.box("분리수거통 투입구",35.42,v,.77,.256,.25,.005,"black")
        s.box("분리수거통 라벨판",35.185,v,.60,.02,.34,.116,"white")
        for x in (35.25,35.57):
            for y in (v-.14,v+.14):
                s.box("분리수거통 발",x,y,.025,.049,.046,.073,"black")
    s.panel("세 칸 분리수거통 글씨",35.172,-2.493,.608,1.152,.10,(-1,0),"h8f1_recycling_labels")
    s.rod("분리수거통 옆 파란 용기",(35.52,-3.18,.045),(35.52,-3.18,.277),.060,"blue")
    s.box("용기 흰 누름손잡이",35.52,-3.18,.275,.067,.076,.072,"chalk")


def waiting_room(s):
    # The open roller shutter in 75 has no leaf at eye height.
    for a,b in ((27.7,28.03),(32.82,33.0)):
        s.box("대기실 입구 콘크리트 벽",.5*(a+b),-7.06,0,b-a,.24,3.17,"concrete",block=True)
    for u in (28.03,32.82):
        s.box("셔터 양옆 깊은 금속 홈",u,-7.047,0,.085,.22,2.78,"metal",block=True)
        s.box("셔터 가이드 검은 틈",u,-6.925,0,.029,.015,2.79,"steel")
    s.box("열린 셔터 금속함",30.425,-7.046,2.754,4.91,.31,.272,"steel")
    s.box("셔터 상단 말림 가장자리",30.425,-6.885,2.752,4.79,.033,.049,"metal")
    # Left of the sightline a flush white partition runs right back to the limit
    # visible in the photograph. Its solid footprint excludes that unseen depth.
    s.box("대기실 소화전 흰 벽",31.87,-10.906,0,2.18,3.167,3.014,"white",block=True)
    s.box("대기실 흰벽 걸레받이",31.87,-9.31,0,2.18,.06,.086,"base")
    s.box("셔터 옆 흰 칸막이",32.98,-9.78,0,.12,5.46,3.017,"white",block=True)
    fire_cabinet(s,31.93,-9.32,(0,1))
    s.box("대기실 측면 기둥",28.54,-9.47,0,.57,.47,3.014,"white",block=True)
    s.box("대기실 흰 측벽",27.803,-9.79,.065,.095,5.32,2.946,"white")
    s.box("대기실 흰 뒷벽",29.23,-12.399,.065,2.97,.08,2.94,"white")
    seat_row(s,28.34,-8.27,3,"waiting_green")
    seat_row(s,28.64,-11.97,3,"waiting_green",across_u=True)
    s.box("대기실 게시판",28.61,-12.317,1.12,1.56,.055,.91,"chalk")
    s.panel("대기실 게시판 인쇄물",28.61,-12.284,1.14,1.53,.86,(0,1),"h8f1_notice")
    for i in range(3):
        u=29.33+i*.45
        glazed_panel(s,"대기공간 끝 고정창",(u,-12.33),(u+.48,-12.33),.09,2.45,
                     frame="metal",pane="waiting_frost",bar=.043)
        s.box("대기공간 뒷창 중간살",u+.24,-12.297,.93,.482,.046,.043,"metal")
    s.box("대기실 입구 사각등",31.67,-7.98,2.971,.34,.74,.042,"light")
    for v in (-8.6,-9.63,-10.68,-11.70):
        for u in (29.32,30.26):
            recessed_light(s,u,v,3.015)


def gallery(s):
    # White return wall ends against a glass double door. The same bin bank
    # fixes its relationship to the oblique view in 76.
    for lo,hi,finish in ((-7.05,-6.67,"concrete"),(-3.77,-3.29,"concrete"),(-3.29,.15,"white")):
        s.box("갤러리 옆 유리복도 벽",35.90,(lo+hi)/2,0,.17,hi-lo,3.18,finish,block=True)
    s.box("갤러리 흰 벽 걸레받이",35.794,-1.57,.01,.045,3.40,.096,"base")
    s.box("갤러리 벽 위 환기구",35.795,-3.00,2.53,.046,.44,.23,"steel")
    for i in range(6):
        s.box("갤러리 환기구 수평 살",35.767,-3.00,2.55+i*.034,.017,.425,.016,"white")
    for a,b in ((-6.67,-6.09),(-4.37,-3.77)):
        glazed_panel(s,"갤러리 문 옆 고정유리",(35.90,a),(35.90,b),.025,2.20,
                     frame="metal",pane="glass",bar=.051)
        s.blocks.append([35.84,a,35.96,b,.035,2.20])
    door(s,35.90,-5.23,(-1,0),1.72,2.195,leaf="glass",key="전시 복도 유리문",
         passage_id="h8-waiting-gallery")
    glazed_panel(s,"갤러리 문 위 고정창",(35.90,-6.67),(35.90,-3.77),2.17,2.72,
                 frame="metal",pane="glass",bar=.055)
    s.box("갤러리 문 위 콘크리트 인방",35.90,-5.22,2.72,.22,2.9,.46,"concrete")
    s.box("갤러리 위층 참",35.42,-2.67,3.12,1.12,5.52,.25,"base")
    s.box("갤러리 위층 가장자리",34.86,-2.67,3.13,.058,5.53,.23,"steel")
    for v in (-5.35,-4.20,-3.05,-1.90,-.75,.05):
        s.rod("윗참 금속 난간 기둥",(34.89,v,3.37),(34.89,v,4.26),.025,"metal")
    for z in (3.60,3.84,4.04,4.26):
        s.rod("윗참 수평 난간",(34.89,-5.35,z),(34.89,.05,z),.023,"metal")
    s.box("갤러리 2층 흰 뒷면",35.94,-2.64,3.36,.14,5.49,2.54,"white")
    s.box("기념 전시판 옆 콘크리트 기둥",33.25,-5.34,0,.59,.56,5.88,"concrete",block=True)
    s.box("60년 전시 배너 실물 판",33.07,-6.10,.035,.105,1.05,2.46,"steel",block=True)
    s.panel("60년 전시 배너 인쇄",33.010,-6.10,.041,1.04,2.44,(-1,0),"h8f1_anniversary_visible")
    fire_cabinet(s,35.828,-8.05,(-1,0))
    # V12 02:10.767, 02:11.000, 02:11.500: two independent frames below the gallery.
    # Reuse the original shell, height, facing, steelwork and depth; along-wall offsets are estimates.
    for center in (31.88,34.06):
        seat_row(s,center,-.266,4,"waiting_green",east=False,across_u=True,gallery_split=True)
    bins(s)


def window_hall(s):
    s.box("창가 전시복도 뒷벽",35.90,-9.78,0,.13,5.46,3.15,"concrete",block=True)
    s.box("전시 복도 회색 점검문",36.002,-8.83,.01,.07,.88,2.08,"steel")
    s.box("점검문 손잡이",36.055,-8.52,.96,.075,.078,.027,"metal")
    for v in (-7.42,-3.17,-1.76,-.42):
        # Slightly turned display boards show their printed faces from the foyer.
        ends=[(36.53+t*.53,v+t*.848) for t in (-.61,.61)]
        for x,y in ends:
            s.box("전시대 금속발",x,y,.015,.45,.077,.033,"steel")
            s.rod("전시대 세로봉",(x,y,.045),(x,y,2.19),.024,"metal")
        horizontal_bar(s,"전시용 세로 인쇄판",ends[0],ends[1],.19,.043,1.94,"poster")
        s.panel("전시대 인쇄 그래픽",36.552,v-.014,.199,1.215,1.918,(.848,-.53),"h8f1_expo_stand")
    s.aperture(39.73,-8.10,(0,1),2.14,.06,2.92)
    for i in range(2):
        x=38.67+i*1.065
        glazed_panel(s,"채광정 정면 고정창",(x,-8.10),(x+1.065,-8.10),.055,2.978,
                     frame="steel",pane="glass",bar=.059)
    s.box("채광정 창가 어두운 벽면",38.588,-3.99,.045,.074,8.17,5.68,"waiting_partition")
    for v in (-8.03,-6.44,-4.85,-3.26,-1.67,-.08):
        s.box("창가 벽체 세로 금속 줄눈",38.537,v,.047,.024,.043,5.68,"steel")
    # The exterior channel is seen straight through the fixed window to the
    # right of the foyer. Only the visible paving, sill and facing facade are built.
    s.box("창밖 채광정 바닥",39.74,-4.04,-.18,2.21,8.25,.15,"concrete")
    s.box("창밖 맞은편 벽",40.84,-4.01,-.45,.15,8.41,4.95,"chalk")
    for i in range(5):
        v=-8.12+i*1.67
        s.box("창밖 마주보는 어두운 고정창",40.746,v+.84,.02,.054,1.42,2.51,"tint")
        s.box("창밖 고정창 가운데살",40.70,v+.84,.04,.039,.045,2.47,"steel")
        s.box("창밖 고정창 수평살",40.70,v+.84,1.14,.042,1.43,.044,"metal")
    for v,count in ((-6.77,3),(-4.55,3),(-2.39,3)):
        seat_row(s,38.20,v,count,"waiting_blue",east=False,window_front_e=(v==-6.77))
    for v in (-10.66,-8.61):
        s.box("창가 복도 천장등",38.34,v,3.117,1.18,.18,.03,"light")
    for v in (-7.65,-3.30,-.38):
        s.box("전시복도 높은 콘크리트 기둥",36.02,v,0,.35,.36,5.88,"concrete")
        s.rod("기둥 위 매달린 전시봉",(36.21,v,2.14),(36.21,v,5.69),.018,"metal")


def build_waiting(s):
    PALETTE.update(waiting_green=("697e38",.6),waiting_blue=("315198",.54),
                   waiting_partition=("565d62",.6),
                   waiting_frost=("9ba5aa",.46))
    waiting_room(s)
    gallery(s)
    window_hall(s)
