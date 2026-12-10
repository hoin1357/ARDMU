"""Architectural details visible from the public corridor in survey images 14–21."""
from survey_geometry import material
from survey_model_details import lettering, plaque


def photo_finish(name, color, roughness, alpha=1):
    """Flat paint, smoked glass and printed lettering have different optical finishes."""
    mat = material(name)
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    rgb = [((v / 255 + .055) / 1.055) ** 2.4 for v in color]
    bsdf.inputs["Base Color"].default_value = (*rgb, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    if alpha < 1:
        bsdf.inputs["Alpha"].default_value = alpha
        bsdf.inputs["Coat Weight"].default_value = .72
        bsdf.inputs["Coat Roughness"].default_value = .09
        mat.surface_render_method = "DITHERED"
    return name


def corridor(s):
    from survey_interiors import recessed_light, door

    paint = photo_finish("h3d_lower_paint", (178,177,171), .68)
    casing = photo_finish("h3d_light_casing", (192,193,187), .57)
    for side in (-1, 1):
        # Split at every wall opening. The public corridor and each doorway stay clear.
        spans = [(-23.7,-19),(-17,-7),(-5,-3.68),(3.70,10.90),
                 (15.18,18.88),(19.95,21.32),(22.65,27.35),(28.67,32.88)]
        if side < 0:
            spans += [(32.94,47.72)]
        for a,b in spans:
            s.box("복도 연회색 반높이 도장", (a+b)/2, side*1.434, .125,
                  b-a, .014, 1.045, paint)
    # The middle passage is an open set of metal fire doors in photo 18.
    door(s,19.5,0,(1,0),2.48,2.30,leaf="steel",key="복도 양개 방화문",
         glass=False,passage_id="h3-fire-doors",opened=True)
    s.box("방화구획 상인방",19.54,0,2.39,.13,2.94,.72,"white")
    plaque(s,"112·106 방향 현판",19.458,0,2.46,2.45,.255,(-1,0),"chalk")
    for v,label in ((.98,"112"),(-.98,"106")):
        lettering(s,"방화구획 호수 글자",19.455,v,2.493,.44,.17,(-1,0),label,"steel")
    s.box("복도 안내판 받침",22.43,1.069,.02,.43,.34,.045,"steel")
    s.box("복도 안내 배너",22.43,1.06,.13,.056,.56,1.48,"black")
    plaque(s,"복도 게시 배너",22.396,1.06,.16,.534,1.41,(-1,0),"blue")
    for z,title,ink in ((1.32,"한울타리","chalk"),(1.17,"학생회비","yellow"),(1.04,"혜택 안내","yellow")):
        lettering(s,"배너 제목",22.391,1.06,z,.45,.126,(-1,0),title,ink)
    for z in (.27,.45,.63,.81):
        plaque(s,"배너 안내 상자",22.391,1.06,z,.47,.145,(-1,0),"chalk",.002)
        for i in range(3):
            plaque(s,"배너 인쇄 선",22.387,1.113,z+.025+i*.027,.24,.008,(-1,0),"steel",.002)
    for u in (-17.2,-10.3,8.15,23.34,31.87,42.37):
        s.box("천장 사각 점검구",u,0,3.081,.37,.37,.011,casing)
        s.box("점검구 뚜껑",u,0,3.074,.34,.34,.007,"white")
        s.rod("천장 원형 감지기",(u+.56,0,3.063),(u+.56,0,3.092),.064,casing,sides=14)
    # Shallow pilasters interrupt the otherwise flush left wall in photo 14.
    for u in (-15.62,-8.28):
        s.box("복도 벽 기둥",u,1.31,.10,.37,.26,2.99,"white",block=True)
        s.box("벽 기둥 하부 도장",u,1.305,.10,.374,.273,1.07,paint)
    for v in (-7.35,-9.27,-11.22):
        s.box("광장 현관 검은 상부 띠",0,v,2.90,7.05,.085,.049,"black")
        s.box("광장 현관 바닥 검은 띠",0,v,.002,7.04,.084,.005,"darkstone")
        for u in (-3.50,3.50):
            s.box("광장 현관 세로 흑색 띠",u,v,.13,.083,.091,2.815,"black")
        for u in (-2.6,-1.35,1.35,2.6):
            recessed_light(s,u,v-.18,3.088)
    for v in (-7.85,-10.05):
        s.box("광장 현관 안내 게시틀",-3.49,v,.80,.062,1.16,1.44,"metal")
        s.panel("광장 현관 오른쪽 게시물",-3.446,v,.85,1.07,1.34,(1,0),"h3_board")
    for u,v,w,d in ((2.19,-11.92,1.50,.75),(-2.96,-10.86,.61,.91)):
        s.box("현관 짙은 매트",u,v,.008,w,d,.013,"black")


def observation_bays(s):
    # Three shallow, independently constructed equipment bays. The camera only
    # sees their near equipment silhouettes through the hallway glazing.
    paint = photo_finish("h3d_lower_paint", (178,177,171), .68)
    reveal = photo_finish("h3d_reveal", (74,78,77), .72)
    interior = photo_finish("h3d_equipment_back", (54,58,57), .84)
    cabinet = photo_finish("h3d_clean_cabinet", (118,126,123), .51)
    under = photo_finish("h3d_clean_underside", (24,28,28), .78)
    smoke = photo_finish("h3d_observation_glass", (103,115,114), .13, .24)
    windows = ((33.10,35.81),(36.30,38.77),(39.20,41.91))
    s.box("관찰창 아래 가림벽",37.50,1.49,0,9.20,.16,.84,paint,block=True)
    s.box("관찰창 위 흰 벽",37.50,1.49,1.95,9.20,.16,1.15,"white")
    last=32.90
    for a,b in windows:
        s.box("관찰창 사이 흰 벽",(last+a)/2,1.49,.84,a-last,.16,1.11,"white")
        mid=(a+b)/2
        for x in (a,b):
            s.box("관찰창 금속 프레임",x,1.416,.825,.058,.132,1.15,"metal")
            s.box("관찰창 수직 고무 가스켓",x+(1 if x==a else -1)*.033,
                  1.411,.857,.012,.082,1.079,under)
        for z in (.828,1.925):
            s.box("관찰창 금속 프레임",mid,1.416,z,b-a,.132,.051,"metal")
        s.panel("투명 관찰창",mid,1.455,.873,b-a-.072,1.053,(0,-1),smoke)
        s.box("장비 뒤 그늘",mid,2.56,.82,b-a,.09,1.17,interior)
        s.box("계측기 하부 받침",mid,2.11,.84,b-a-.3,.53,.22,under)
        last=b
    s.box("관찰창 끝 흰 벽",(last+42.10)/2,1.49,.84,42.10-last,.16,1.11,"white")

    # Opaque chassis, small display apertures and pipe gauges visible in photos 19/20.
    # All parts sit behind the corridor window and in front of its shallow back.
    for x,y,w,h in [(33.93,2.03,.65,.86),(35.10,2.18,.60,.66),
                    (36.95,2.23,.67,.79),(37.94,2.08,.43,.58),(40.76,2.22,.72,.80)]:
        s.box("클린룸 금속 계측기",x,y,.96,w,.47,h,cabinet)
        s.box("장비 하부 차콜 패널",x,y-.24,.98,w-.042,.022,.22,reveal)
        s.box("계측기 디스플레이",x,y-.245,1.30,w*.52,.018,.15,under)
        s.box("계측기 가로 손잡이",x+w*.24,y-.26,1.20,.09,.032,.014,"metal")
    for x in (33.39,33.56,35.42):
        s.rod("측정기 금속 관",(x,1.91,.89),(x,1.91,1.36),.024,"metal")
        s.rod("측정기 금속 연결관",(x,1.91,1.34),(x+.12,1.91,1.39),.024,"metal")
        s.rod("금속 압력계",(x,1.88,1.32),(x,1.84,1.32),.055,"metal",sides=12)
    lettering(s,"클린룸 S 입체 로고",33.72,1.39,2.055,.76,.67,(0,-1),"S","blue")
    for i in range(7):
        plaque(s,"S 로고 하단 줄",33.72,1.384,2.085+i*.038,.63,.017,(0,-1),"white",.002)
    lettering(s,"클린룸 벽 영문 입체 글씨",36.22,1.391,2.387,4.17,.38,(0,-1),
              "emiconductor Cleanroom","blue")
    lettering(s,"클린룸 벽 한글 입체 글씨",35.49,1.391,2.136,2.90,.19,(0,-1),
              "반도체클린룸 부트캠프사업단","blue")
    lettering(s,"클린룸 아래쪽 글씨",39.39,1.400,.59,2.9,.13,(0,-1),
              "DESIGN YOUR MIRAE, DESIGN YOUR FUTURE","blue")
    lettering(s,"관찰창 위 학과 글씨",40.76,1.403,2.02,.65,.18,(0,-1),"DMU","blue")


def blue_door_face(s):
    # Blue and ivory paint follow the actual diagonal across the casing and the
    # closed double doors; no picture of a door or space is applied to a leaf.
    u=44.6
    left,right=u-1.19,u+1.19
    s.box("클린룸 문 위 청색 마감",u,1.337,2.30,2.65,.13,.79,"blue")
    for x in (left-.075,right+.075):
        s.box("클린룸 청색 문선",x,1.303,.01,.149,.095,2.33,"blue")
    s.face("클린룸 사선 흰 마감",[(left-.147,1.250,.026),(u-.13,1.250,.026),
                              (left-.147,1.250,2.88)],"white",
           uv=[(0,0),(1,0),(0,1)])
    lettering(s,"클린룸 표제",u-.24,1.256,2.365,1.37,.20,(0,-1),"반도체클린룸","chalk")
    lettering(s,"클린룸 영문 표제",u+.72,1.256,2.373,.54,.053,(0,-1),"Semiconductor Cleanroom","chalk")
    for off in (-.31,.31):
        s.box("클린룸 세로 관찰창",u+off,1.244,1.14,.102,.053,.64,"black")
        s.box("클린룸 세로창 유리",u+off,1.213,1.17,.074,.014,.58,"tint")
    lettering(s,"클린룸 문 소개",u+.68,1.264,1.735,.47,.061,(0,-1),"반도체클린룸은","chalk")
    for i in range(21):
        w=.40 if i%5 else .29
        plaque(s,"이용안내 인쇄 선",u+.46+w/2,1.264,1.69-i*.041,w,.009,(0,-1),"chalk",.003)
    for j in (-.99,-.68):
        plaque(s,"클린룸 문 게시문",u+j,1.242,1.22,.26,.41,(0,-1),"white")
        for i in range(10):
            plaque(s,"게시문 인쇄 선",u+j,1.24,1.25+i*.03,.21,.005,(0,-1),"steel",.002)


def stair_landing(s):
    """The connected seats, high window and handrails visible up the flight in #17."""
    from survey_interiors import recessed_light

    u=13.05
    cill=2.12
    window_height=1.81
    s.aperture(u,8.25,(0,-1),2.84,cill,window_height)
    window_light = photo_finish("h3d_landing_daylight",(205,219,226),.36,.43)
    bsdf=material(window_light).node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Emission Color"].default_value=(.86,.93,1,1)
    bsdf.inputs["Emission Strength"].default_value=5.0
    for x in (u-1.40,u,u+1.40):
        s.box("계단참 창틀",x,8.22,cill,.045,.14,window_height,"metal")
    for z in (cill,cill+.44,cill+window_height):
        s.box("계단참 수평 창틀",u,8.22,z,2.85,.14,.049,"metal")
    for x in (u-.70,u+.70):
        for z,h in ((cill+.04,.39),(cill+.496,1.28)):
            s.panel("계단참 채광 유리",x,8.25,z,1.35,h,(0,-1),window_light)
    # The two rail details differ: plain steel on the left, three steel rails
    # and a higher timber handrail on the right, screwed to the landing wall.
    hi=u+1.43
    for z,r,mat in ((.29,.018,"metal"),(.48,.017,"metal"),(.68,.019,"metal"),(.993,.045,"oak")):
        s.rod("계단 오른쪽 목재 손스침과 수평 가드",(hi,1.88,z+.04),(hi,5.32,z+1.79),r,mat,sides=8)
        s.rod("오른쪽 참 손스침",(hi,5.31,z+1.79),(hi,7.93,z+1.79),r,mat,sides=8)
    for v in (2.01,3.01,4.04,5.12):
        z=(v-1.8)*.16/.31+.28
        s.rod("오른쪽 손스침 기둥",(hi,v,z-.16),(hi,v,z+.79),.031,"metal",sides=8)
    # Narrow two-tone plaster at the sides keeps the step edges and first tread legible.
    paint=photo_finish("h3d_lower_paint",(178,177,171),.68)
    for x in (11.54,14.56):
        inner=x+(.012 if x<13 else -.012)
        s.box("계단 옆 흰 벽",x,3.52,0,.020,3.49,4.28,"white")
        s.face("경사진 벽의 하부 도장",[(inner,1.80,.02),(inner,5.25,.02),
                                    (inner,5.25,2.92),(inner,1.80,1.17)],paint)
    for v in (5.56,6.04,6.52,7.0,7.48):
        s.box("계단참 연결 의자 좌판",u-1.12,v,2.136,.35,.44,.044,"oak",block=True)
        s.box("계단참 연결 의자 등받이",u-1.31,v,2.16,.049,.43,.265,"oak")
    # #17 and V23 show the common feet spreading toward the wall and aisle.
    # Preserve the existing seat row, support stations, steel and landing.
    center=u-1.13
    for v in (5.53,6.95,7.53):
        for side,foot in ((-1,-.145),(1,.160)):
            s.rod("의자 공용 금속 다리 · 벌림",(center+foot,v,1.76),
                  (center+side*.093,v,2.123),.018,"steel")
        s.rod("의자 공용 금속 다리 · 상단 연결",(center-.099,v,2.123),
              (center+.099,v,2.123),.016,"steel")
    s.rod("의자 아래 연결 프레임",(u-1.12,5.4,2.11),(u-1.12,7.58,2.11),.025,"steel")
    for v in (4.65,6.34,7.45):
        recessed_light(s,u-.79,v,4.325)
    # Blue arrow on the photographed lower tread.
    x,y,z=u+.65,1.98,.177
    s.rod("계단 진행방향 표시",(x,y,z-.005),(x,y,z),.083,"blue",sides=20)
    arrow=[(-.011,-.044),(.011,-.044),(.011,.016),(.034,-.006),(.045,.007),
           (0,.051),(-.045,.007),(-.034,-.006),(-.011,.016)]
    s.face("계단 진행방향 화살표",[(x+a,y+b,z+.0013) for a,b in arrow],"chalk",
           uv=[(.5+a*8,.5+b*8) for a,b in arrow])
