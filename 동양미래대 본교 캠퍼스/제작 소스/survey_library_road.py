"""Public street faces seen from the registered library and Hall 1 panoramas.

The 2025 orthophoto fixes the pavement/roof edges. The shop signs are
rectified pieces of their own visible surfaces. The 2026 street photographs
also show the blue and green buses stopped at the Gyeongin-ro island.
"""
from math import cos, radians, sin, tau
from pathlib import Path

from campus_dem import ground_z
from survey_geometry import Space, image_node, material


ASSETS = Path(__file__).with_name("survey_library_assets")


def source_signs():
    for path in ASSETS.glob("*.jpg"):
        mat = material("library_road_" + path.stem)
        shader = mat.node_tree.nodes.get("Principled BSDF")
        if not shader.inputs["Base Color"].is_linked:
            tex = image_node(mat, path)
            mat.node_tree.links.new(tex.outputs["Color"], shader.inputs["Base Color"])
        shader.inputs["Roughness"].default_value = .67


def station(roots, title, x, y, heading):
    return Space(roots, "LAND", title, (x, y, ground_z(x,y)), heading)


def strip(s, name, a, b, base, top, mat):
    s.face(name, [(*a,base), (*b,base), (*b,top), (*a,top)], mat,
           uv=[(0,0),(1,0),(1,1),(0,1)])


def eatery(roots):
    # The camera at (-12.20,-19.17) looks across the narrow sidewalk.
    # This row follows the orthophoto roof edge between x=-17 and x=-1.5.
    s = station(roots, "도서관 서쪽 경인로 상점 입면", -10.01,-13.47,-10.2)
    s.box("사진에 보이는 낮은 상가 외벽",0,1.8,-.18,13.9,3.65,6.45,"base","walk_fixture")
    for x,w in [(-5.1,3.7),(-2.56,1.31),(.99,5.7),(4.35,.94),(6.07,2.28)]:
        s.box("돌출 석재 기둥",x-w/2,-.091,.035,.18,.18,2.72,"chalk")
        s.box("상점 개구부",x,-.118,.07,w-.19,.085,2.64,"black")
        s.box("1층 유리",x,-.17,.16,w-.22,.045,2.37,"tint")
        for f in (-.45,0,.45):
            s.box("유리의 검은 금속 틀",x+w*f,-.202,.14,.038,.061,2.43,"black")
        s.box("하부 받침",x,-.22,.04,w,.28,.125,"darkstone")
        s.box("2층 창",x,-.13,3.35,w-.17,.085,2.27,"tint")
        s.box("상부 갈색 창틀",x,-.175,3.34,w,.06,.083,"wood")
        s.box("상부 갈색 창틀",x,-.175,5.56,w,.06,.085,"wood")
        for f in (-.46,0,.46):
            s.box("상부 갈색 세로틀",x+w*f,-.175,3.36,.065,.06,2.18,"wood")
    s.box("식당 아이보리 파시아",.74,-.17,2.56,6.0,.22,.57,"chalk")
    s.panel("돈카츠 식당 간판",.73,-.291,2.64,5.83,.38,(0,-1),"library_road_restaurant-sign")
    s.panel("현관 메뉴 사진",-1.37,-.215,1.03,.74,1.33,(0,-1),"library_road_restaurant-menu")
    s.panel("식당 전면 유리의 카운터",.42,-.213,.39,1.79,1.91,(0,-1),"library_road_restaurant-door")
    s.panel("테이블 옆 앞창",2.58,-.213,.40,1.70,1.87,(0,-1),"library_road_restaurant-window")
    for x in (-.53,1.48,3.51):
        s.box("흰 창기둥",x,-.209,.09,.12,.10,2.43,"chalk")
    s.box("왼쪽 분홍 매장 간판",-3.14,-.17,1.87,1.53,.20,1.52,"sign_rose")
    s.panel("왼쪽 분홍 상가 표지",-3.14,-.28,1.90,1.49,1.46,(0,-1),"library_road_pink-sign")
    s.finish()


def pocket_plaza(roots):
    s=station(roots,"도서관 앞 보도 쉼터",20.22,-15.13,-10.3)
    # Irregular recess beside the small food shop, directly behind its curb.
    s.face("쉼터 안쪽 방형 포장",[(-5,-3,.012),(7,-3,.012),(7,6.2,.012),(-5,5.3,.012)],"paving","walk_surface")
    s.box("옆 상점의 낮은 외벽",-7.10,.9,-.30,4.75,7.8,3.75,"chalk","walk_fixture")
    for j in range(5):
        v=-.05+j*.74
        s.box("측면 통풍구",-4.70,v,.77,.06,.46,1.43,"steel")
        for k in range(8):
            s.box("측면 통풍구 가로날",-4.65,v,.81+k*.158,.048,.44,.047,"base")
    s.panel("가게 옆 동네 지도",-4.64,-1.03,.89,.64,1.14,(1,0),"library_road_court-plan")
    s.box("분식점 노란 차양",-7.10,-3.04,2.34,4.79,.57,.18,"yellow")
    s.box("분식점 유리 정면",-7.1,-3.06,.06,4.4,.12,2.30,"tint")
    s.panel("상점 차양 아래 유리",-7.27,-3.13,.22,3.76,1.94,(0,-1),"library_road_takeout-glass")
    s.panel("분식점 간판",-7.08,-3.13,2.66,3.62,.66,(0,-1),"library_road_takeout-sign")
    s.panel("분식점 입간판",-5.47,-3.36,.13,.88,1.94,(0,-1),"library_road_takeout-menu")

    cx,cy=1.76,1.05
    for j in range(40):
        a,b=tau*j/40,tau*(j+1)/40
        def p(r,t,h):return (cx+r*cos(t),cy+r*sin(t),h)
        s.face("둥근 차양 외곽",[p(2.41,a,2.66),p(2.41,b,2.66),p(2.41,b,2.91),p(2.41,a,2.91)],"steel")
        s.face("차양 테 위",[p(2.41,a,2.91),p(2.41,b,2.91),p(2.03,b,2.92),p(2.03,a,2.92)],"base")
        s.face("차양 테 밑",[p(2.03,a,2.66),p(2.03,b,2.66),p(2.41,b,2.66),p(2.41,a,2.66)],"black")
        if j%2==0:
            s.rod("차양 아래 방사형 부재",p(.16,a,2.82),p(2.39,a,2.76),.035,"steel")
    s.rod("차양 중앙 기둥",(cx,cy,.02),(cx,cy,2.90),.135,"steel","walk_fixture",sides=14)
    for j,(x,y) in enumerate([(-2.29,1.52),(-1.63,.15),(-.45,-.72),(2.80,-.46),(4.05,.48),(4.37,1.45)]):
        s.rod(f"쉼터 독립 좌석 {j+1}",(x,y,.02),(x,y,.445),.28,"wood","walk_fixture",sides=14)
        s.rod("짙은 좌석 상판",(x,y,.444),(x,y,.474),.29,"darkstone",sides=14)
    s.finish()


def sidewalk(roots):
    # The curb turns northeast past the plaza entry. The bicycles are behind
    # the guard rail along the wall, visible in both 6256 and 2286.
    s=station(roots,"1호관 가로변 자전거 거치대와 보행 신호",54.6,-8.03,26.2)
    for x in (-3.5,-2.4,-1.3,-.2,.9,2,3.1,4.2,5.3,6.4):
        for dx in (-.32,.32):
            s.rod("은색 거치대",(x+dx,.15,.02),(x+dx,.15,.68),.024,"metal")
        s.rod("은색 거치대",(x-.32,.15,.68),(x-.22,.15,.78),.024,"metal")
        s.rod("은색 거치대",(x-.22,.15,.78),(x+.22,.15,.78),.024,"metal")
        s.rod("은색 거치대",(x+.22,.15,.78),(x+.32,.15,.68),.024,"metal")
    for j,x in enumerate((-2.75,-.92,1.0,3.16,5.15)):
        # Wheel planes point toward the curb; small variations match stored bicycles.
        for y in (-.61,.49):
            for k in range(18):
                a,b=tau*k/18,tau*(k+1)/18
                s.rod("자전거 바퀴",(x,y+.315*cos(a),.34+.315*sin(a)),
                      (x,y+.315*cos(b),.34+.315*sin(b)),.022,"black",sides=5)
        frame="steel" if j%2 else "metal"
        nodes=[(x,-.61,.34),(x,-.17,.35),(x,.02,.76),(x,.42,.77),(x,.49,.34)]
        for a,b in ((0,1),(1,2),(2,0),(2,3),(3,1),(3,4)):
            s.rod("자전거 프레임",nodes[a],nodes[b],.026,frame,sides=6)
        s.box("자전거 안장",x,.01,.77,.16,.22,.055,"black")
        s.rod("자전거 손잡이",(x-.21,.41,.87),(x+.21,.41,.87),.017,"steel")
    for x in (0,3.1,6.2,9.3,12.4):
        s.rod("보도 금속 지주",(x,-3.35,.0),(x,-3.35,1.03),.040,"steel")
        if x<12:
            s.box("보도 안전 난간",x+1.55,-3.35,.90,3.10,.06,.06,"steel")
            s.box("보도 안전 난간",x+1.55,-3.35,.16,3.10,.045,.043,"steel")
            for k in range(10):s.box("난간 세로살",x+.14+k*.30,-3.35,.18,.026,.043,.74,"steel")
    s.rod("횡단보도 신호 기둥",(-.47,-3.29,.0),(-.47,-3.29,3.46),.066,"metal")
    s.box("보행 신호등",-.47,-3.33,2.15,.37,.24,.71,"steel")
    s.box("보행 신호 렌즈",-.47,-3.462,2.21,.29,.031,.56,"black")
    s.finish()


def posted_banners(roots):
    # Both narrow cloths are tied across the apron in the 6256 panorama.
    # Their elevation is inferred from the shop/floor scale in the photograph.
    s=station(roots,"1호관 보도 위 거리뷰 게시물",32.8,-16.75,7.0)
    for u,v,h in [(-9.04,.36,6.27),(11.05,-.31,6.59)]:
        s.rod("게시 와이어 고정 기둥",(u,v,-.02),(u,v,h),.077,"steel")
    for key,low,high,left,right,mat in [
            ("상단 천",4.34,5.71,-5.81,4.39,"library_road_notice-top"),
            ("하단 천",2.83,4.04,-3.46,5.63,"library_road_notice-bottom")]:
        # A small catenary keeps the banner from reading like a solid billboard.
        for j in range(12):
            a,b=j/12,(j+1)/12
            def vertex(t,z):
                sag=4*t*(1-t)
                return left+(right-left)*t,-.07*sag,z-.13*sag
            s.face(key,[vertex(a,low),vertex(b,low),vertex(b,high),vertex(a,high)],mat,
                   uv=[(a,0),(b,0),(b,1),(a,1)])
        s.rod("상단 고정선",(-9.04,.36,high+.06),(left,0,high),.013,"steel")
        s.rod("상단 고정선",(right,0,high),(11.05,-.31,high+.055),.013,"steel")
    s.finish()


def bus(s,x,y,body):
    w,length=2.45,10.48
    s.box("정차 차량 하부",x,y,.29,length-.24,w-.12,.52,"darkstone")
    s.box("저상버스 도색 차체",x,y,.46,length,w,1.04,body,"walk_fixture")
    s.box("차량 위 유리 띠",x,y,1.49,length-.11,w-.05,1.16,"tint")
    s.box("차량 흰 지붕",x,y,2.65,length-.27,w-.08,.21,"chalk")
    s.box("지붕 냉방기",x-.9,y,2.85,2.65,1.64,.24,"chalk")
    for side in (-1,1):
        v=y+side*(w/2-.018)
        for j in range(8):
            s.box("버스 검은 창틀",x-length*.45+j*1.32,v,1.48,.046,.055,1.19,"black")
        s.box("버스 옆 흰 하단 띠",x,v+side*.028,.66,length-.7,.035,.14,"chalk")
        glass_v=y+side*(w/2+.016)
        s.panel("시내버스 옆유리",x,glass_v,1.61,length-.86,.91,(0,side),
                "library_road_"+body+"-bus-window")
        s.panel("차량 옆면의 광고 패널",x+.28,y+side*(w/2+.028),.70,3.73,.62,(0,side),
                "library_road_"+body+"-bus-side")
        for axle in (-3.13,3.01):
            start=(x+axle,y+side*1.07,.47);end=(x+axle,y+side*1.27,.47)
            s.rod("차량 타이어",start,end,.45,"black",sides=20)
            s.rod("은회색 휠",end,(end[0],end[1]+side*.012,end[2]),.23,"metal",sides=16)
    for v in (-.84,.84):
        s.box("버스 전조등",x+length/2+.01,y+v,.80,.034,.29,.13,"chalk")


def transit(roots):
    # The orthophoto shows the same raised centre platform and queue of buses.
    # Only the photographed stopped state is represented.
    s=station(roots,"경인로 중앙정류장",88.15,-12.18,24.8)
    bus(s,-2.0,.0,"blue")
    bus(s,12.25,.0,"green")
    for i in range(17):
        x=-18+i*2.25
        s.rod("중앙 분리대 지주",(x,-3.8,.02),(x,-3.8,.73),.046,"metal")
        if i<16:
            for h in (.31,.60):
                s.rod("분리대 수평 파이프",(x,-3.8,h),(x+2.25,-3.8,h),.042,"metal")
    s.finish()


def apply(roots):
    source_signs()
    eatery(roots)
    pocket_plaza(roots)
    sidewalk(roots)
    posted_banners(roots)
    transit(roots)
